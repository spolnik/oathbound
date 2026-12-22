import { test, expect } from "@playwright/test";
for (const width of [1440, 390])
  test("Vault · move and attack at " + width, async ({ page }) => {
    test.setTimeout(80000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    const shot = async (name: string) =>
      page.screenshot({ path: ".cache/vault" + name + width + ".jpg" });
    await page.goto("/");
    await page.getByRole("button", { name: /Ashwing’s vault/ }).click();
    await shot("Intro");
    await page.getByRole("button", { name: "Enter the vault" }).click();
    const move = page.getByRole("button", { name: /Move to D3/ });
    await expect(move).toBeVisible({ timeout: 20000 });
    await expect(page.locator(".skillMedal .skillPaint").first()).toBeVisible();
    expect(
      (await page.locator(".skillMedal .skillPaint").first().boundingBox())!
        .width,
    ).toBeGreaterThan(35);
    await shot("Start");
    const medal = page.getByRole("button", { name: /^Piercing shot/ });
    const rect = (await medal.boundingBox())!;
    const client = await page.context().newCDPSession(page);
    const x = rect.x + rect.width / 2,
      y = rect.y + rect.height / 2;
    if (width === 390)
      await client.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y }],
      });
    else {
      await page.mouse.move(x, y);
      await page.mouse.down();
    }
    await expect(page.getByRole("tooltip")).toContainText("200% of ATK");
    await shot("Inspect");
    if (width === 390)
      await client.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    else await page.mouse.up();
    await expect(page.getByRole("tooltip")).toHaveCount(0);
    await expect(medal).toHaveAttribute("aria-pressed", "false");
    await expect(move).toBeVisible();
    if (width === 390)
      await page.getByRole("button", { name: "Switch camera angle" }).click();
    await move.click({ timeout: 4000 });
    await expect(
      page.getByRole("button", { name: "Moved", exact: true }),
    ).toBeVisible();
    await shot("Moved");
    await medal.click();
    await expect(medal).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: /Target Ashwing/ }).click();
    await expect(page.locator(".orderHeader h2")).toHaveText("Aldric");
    await shot("Melee");
    const locked = page.getByRole("button", {
      name: /Shield bash Out of reach/,
    });
    await expect(locked).toBeDisabled();
    await locked.focus();
    await page.keyboard.down("Space");
    await expect(page.getByRole("tooltip")).toContainText("Taunts");
    await page.keyboard.up("Space");
    await page.getByRole("button", { name: /Move to D6/ }).click();
    await expect(
      page.getByRole("button", { name: "Moved", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: /Target Ashwing/ }).click();
    await expect(page.locator(".orderHeader h2")).toHaveText("Gareth");
    await page.getByRole("button", { name: "Leave trial" }).click();
    await expect(
      page.getByRole("button", { name: /Ashwing’s vault/ }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });
