import { test, expect } from "@playwright/test";
test("Play the trial through the vault and inspect the spoils", async ({
  page,
}) => {
  test.setTimeout(155000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/#ashwing");
  await page.getByRole("button", { name: "Enter the vault" }).click();
  await expect(page.getByRole("button", { name: /Move to D3/ })).toBeVisible({
    timeout: 24000,
  });
  const speed = page.getByTitle("Battle speed");
  await page.getByRole("switch", { name: "Auto battle" }).click();
  const cast = page.locator(".castMedal");
  await cast.hover();
  await page.mouse.down();
  await expect(page.getByRole("tooltip")).toContainText("Casting");
  const name = await page.locator(".castLine h2").textContent();
  await page.waitForTimeout(1700);
  await expect(page.locator(".castLine h2")).toHaveText(name!);
  await page.screenshot({ path: ".cache/vaultAutoInspect.jpg" });
  await page.mouse.up();
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await speed.click();
  await speed.click();
  // The third strike covers the entire vault. A regular wing sweep begins only in phase two.
  await expect(
    page.getByText(/Phase 1 .*Vault inferno .*No safe hex/),
  ).toBeVisible({
    timeout: 55000,
  });
  await expect(page.locator("canvas[data-flight=true]")).toBeVisible({
    timeout: 24000,
  });
  await page.screenshot({ path: ".cache/vault-flight.jpg" });
  await expect(page.locator(".prophecy")).toContainText(
    /Phase 2 .*Wing sweep/,
    {
      timeout: 72000,
    },
  );
  await page.screenshot({ path: ".cache/vault-late.jpg" });
  await expect(page.getByRole("heading", { name: "Coalheart" })).toBeVisible({
    timeout: 95000,
  });
  await expect(page.locator("canvas[data-model=coalheart]")).toBeVisible();
  await expect(page.locator("canvas[data-model=coalheart]")).toHaveAttribute(
    "data-reveal",
    "ready",
    { timeout: 12000 },
  );
  await page.screenshot({ path: ".cache/vaultReward.jpg" });
  await page.getByRole("button", { name: "Fight again" }).click();
  await expect(
    page.getByRole("heading", { name: "Ashwing’s vault" }),
  ).toHaveCount(0, { timeout: 15000 });
  await page.getByRole("button", { name: "Leave trial" }).click();
  await expect(
    page.getByRole("button", { name: "Begin the King’s Road" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
