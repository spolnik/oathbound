import { test, expect } from "@playwright/test";
for (const [width, height] of [
  [1440, 900],
  [390, 844],
]) {
  test(
    "battle, equip, summon and reload at " + width,
    async ({ page }, info) => {
      await page.setViewportSize({ width, height });
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto("/");
      const click = (name: RegExp) =>
        page.getByRole("button", { name }).click();
      await expect(page.getByText("Outrider Camp")).toBeVisible();
      await page.screenshot({
        path: info.outputPath("campaign.png"),
        fullPage: true,
      });
      await click(/Stage 1.2/);
      await expect(
        page.getByRole("button", { name: /Clear 1/ }),
      ).toBeDisabled();
      await click(/Stage 1.1/);
      await click(/Begin battle/i);
      await click(/Pause/);
      await click(/Skip/);
      await click(/View in armory/);
      await click(/Enhance/);
      await click(/^Equip · Aldric/);
      await page.reload();
      await expect(page.getByText("Watch Hill")).toBeVisible();
      await click(/^Armory$/);
      await expect(page.getByText("Unequip · Aldric")).toBeVisible();
      await click(/^Summon$/);
      await expect(page.getByText(/Legendary in 80/)).toBeVisible();
      await expect(page.locator("canvas")).toBeVisible();
      await page.screenshot({
        path: info.outputPath("summon.png"),
        fullPage: true,
      });
      await click(/Summon ×10/);
      await expect(page.locator(".reveal")).toHaveCount(10);
      await click(/^Knights$/);
      await page.locator(".rosterKnight").last().click();
      await click(/Add to party/);
      await click(/Replace Aldric/);
      await page.reload();
      await expect(page.getByTitle("Aldric")).toHaveCount(0);
      await expect(page.getByRole("alert")).toHaveCount(0);
      expect(errors).toEqual([]);
    },
  );
}

test("backup round trip", async ({ page }) => {
  await page.goto("/");
  const settings = page.getByRole("button", { name: "Settings" });
  await settings.click();
  const downloaded = page.waitForEvent("download");
  await page.getByText("Export save").click();
  const file = await (await downloaded).path();
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: /Begin battle/i }).click();
  await page.getByText("Skip").click();
  await page.getByText("Next stage").click();
  await settings.click();
  await page.getByLabel("Import a backup").setInputFiles(file);
  await page.getByText("Replace current save").click();
  await page.reload();
  await expect(page.getByText("Outrider Camp")).toBeVisible();
  await expect(page.getByText("0 / 5 stages cleared")).toBeVisible();
});

for (const [width, height] of [
  [390, 844],
  [1366, 768],
]) {
  test("party picker and damage at " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const click = (name: RegExp) => page.getByRole("button", { name }).click();
    await expect(page.locator(".dossier .roleBadge")).toHaveCount(8);
    await click(/Change Rowan/);
    await expect(
      page.getByRole("button", { name: "Select Rowan" }),
    ).toHaveAttribute("aria-pressed", "true");
    await click(/Finn/);
    await page.getByText("Cancel", { exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Change Rowan" }),
    ).toBeVisible();
    await click(/Choose party/);
    await click(/Select Rowan/);
    await page.screenshot({
      path: info.outputPath("party.png"),
      animations: "disabled",
    });
    await click(/Finn/);
    await click(/Save party/);
    await page.reload();
    await click(/Begin battle/i);
    await expect(
      page.locator(".liveDamage").filter({ hasText: /[1-9]/ }).first(),
    ).toBeVisible();
    await click(/Pause/);
    await expect(page.locator(".fighter .roleBadge")).toHaveCount(8);
    await page.screenshot({ path: info.outputPath("live.png") });
    await click(/Skip/);
    await expect(page.locator(".allies .sideTotal b")).toHaveText("1,020");
    await expect(page.locator(".score")).toHaveCount(8);
    await expect(page.locator(".allies")).toContainText("Finn");
    await expect(page.locator(".opposition")).toContainText("Raider 2");
    await page.screenshot({
      path: info.outputPath("report.png"),
      animations: "disabled",
    });
    const incoming = await page.locator(".opposition .sideTotal b").innerText();
    await click(/Damage taken/);
    await expect(page.locator(".allies .sideTotal b")).toHaveText(incoming);
    await click(/Healing/);
    await expect(page.locator(".opposition .sideTotal b")).toHaveText("0");
    await click(/Fight again/);
    await expect(page.locator(".liveDamage")).toHaveCount(8);
    await expect(page.locator(".liveDamage").first()).toHaveText("0 DMG");
  });
}

for (const width of [390, 1366]) {
  test("loadout and gallery at " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 768 });
    await page.goto("/");
    const click = (name: RegExp) => page.getByRole("button", { name }).click();
    await click(/^Knights$/);
    await expect(page.locator(".rosterKnight")).toHaveCount(6);
    await expect(page.locator(".slot")).toHaveCount(6);
    await click(/^Rowan Ranger/);
    await click(/^Boots · Empty/);
    await expect(page.getByLabel("Filter slot")).toHaveValue("5");
    await expect(page.getByRole("heading", { name: "Rowan" })).toBeVisible();
    await click(/^Gallery$/);
    await expect(page.locator(".archive .card")).toHaveCount(12);
    await click(/^Legendary/);
    await expect(page.locator(".archive .card")).toHaveCount(2);
    await click(/^Seraph Legendary/);
    await expect(page.locator(".story")).toContainText("winged helm");
    await click(/^Rare /);
    await click(/^Elara Rare/);
    await click(/^View in Knights/);
    await expect(page.getByRole("heading", { name: "Elara" })).toBeVisible();
    await click(/^Campaign$/);
    await click(/Begin battle/i);
    await click(/Skip/);
    await click(/View in armory/);
    await click(/^Equip · Elara/);
    await expect(page.locator(".slot .gearTile:not(.vacant)")).toHaveCount(1);
    await page.screenshot({
      path: info.outputPath("loadout.png"),
      animations: "disabled",
    });
    await click(/^Aldric Guardian/);
    await click(/^Transfer · Aldric/);
    await click(/^Elara Cleric/);
    await expect(page.locator(".slot .gearTile:not(.vacant)")).toHaveCount(0);
    await expect(page.locator(".rosterKnight").first()).toBeInViewport();
  });
}
