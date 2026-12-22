import { test, expect } from "@playwright/test";
for (const width of [1440, 390])
  test("Riders signal, ride and return · " + width, async ({ page }) => {
    test.setTimeout(155000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const shot = (name: string) =>
      page.screenshot({ path: ".cache/cavalry" + name + width + ".jpg" });
    const mobile = width === 390;
    await page.setViewportSize({ width, height: mobile ? 844 : 900 });
    await page.addInitScript(() =>
      localStorage.setItem("oathbound.battleSpeed", "4"),
    );
    await page.goto("/#cavalry");
    await page.waitForLoadState("networkidle");
    await shot("Trial");
    await page
      .getByRole("button", { name: "Ride out" })
      .click({ timeout: 8000 });
    const actor = page.locator(".orderHeader h2");
    await expect(actor).toHaveText("Rowan", { timeout: 30000 });
    await shot("Start");
    const signal = page.getByRole("button", { name: "Signal", exact: true });
    await signal.click({ timeout: 6000 });
    await expect(
      page.getByRole("button", { name: /^Column 5/ }),
    ).toBeDisabled();
    const tip = page.locator(".signalColumns [data-suggested]");
    await expect(tip).toHaveCount(1);
    await expect(tip).toHaveAccessibleName(/Suggested/);
    await expect(page.locator(".rideCommand small")).toContainText("in path");
    await shot("Command");
    if (mobile) {
      await page.getByRole("button", { name: "Relief", exact: true }).click();
      await expect(tip).toHaveCount(0);
      await expect(page.locator(".rideCommand small")).toContainText(
        "No wounds",
      );
      await page.getByRole("button", { name: /^Column 2/ }).click();
    } else {
      await page
        .getByRole("button", { name: "Charge Osric" })
        .click({ timeout: 6500 });
    }
    await expect(actor).toHaveText("Rowan", { timeout: 7000 });
    await expect(signal).toHaveCount(0);
    await expect(page.locator(".friendlyPlan")).toContainText(
      mobile ? "Heal · 2" : "Charge · 7",
    );
    await page.getByRole("switch", { name: "Auto battle" }).click();
    await page.waitForFunction(
      () =>
        document
          .querySelector("canvas[data-riders]")
          ?.getAttribute("data-riders") === "enemy",
      undefined,
      { timeout: 53000 },
    );
    await page.waitForTimeout(140);
    await shot("Impact");
    await expect(page.locator(".friendlyPlan")).toContainText("Seraph", {
      timeout: 20000,
    });
    await expect(page.getByRole("button", { name: "Fight again" })).toBeVisible(
      { timeout: 95000 },
    );
    expect(errors).toEqual([]);
  });

test("portrait signals select a rider lane without moving a fighter", async ({
  page,
}) => {
  await page.goto("/#cavalry");
  await page.getByRole("button", { name: "Ride out" }).click();
  await page
    .getByRole("button", { name: "Portraits", exact: true })
    .click({ timeout: 30000 });
  const moves = page.locator(".hexFallback [aria-label^='Move to']");
  await expect(moves.first()).toBeVisible();
  await page.getByRole("button", { name: "Signal", exact: true }).click();
  await expect(moves).toHaveCount(0);
  await page.locator(".hexFallback [data-rival=false]:enabled").first().click();
  await expect(page.locator(".friendlyPlan")).toContainText("Heal");
  await expect(page.locator(".orderHeader h2")).toHaveText("Rowan");
  await expect(moves.first()).toBeVisible();
});

test("Auto shows revised orders before the company arrives", async ({
  page,
}) => {
  test.setTimeout(80000);
  await page.addInitScript(() =>
    localStorage.setItem("oathbound.battleSpeed", "4"),
  );
  await page.goto("/#cavalry");
  await page.getByRole("button", { name: "Ride out" }).click();
  await expect(page.locator(".orderHeader h2")).toHaveText("Rowan", {
    timeout: 30000,
  });
  const updated = page.locator(".riderPlans [data-revised=true]").first();
  await expect(updated).toHaveCount(0);
  await page.getByRole("switch", { name: "Auto battle" }).click();
  await expect(updated).toBeVisible({ timeout: 38000 });
  await expect(updated).toHaveAttribute("title", /^Changed orders/);
  await expect(updated).toContainText("R2");
  await page.screenshot({ path: ".cache/cavalryRevised.jpg" });
});
