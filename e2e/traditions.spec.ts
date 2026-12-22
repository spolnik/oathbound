import { test, expect, type Page } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { emptyBook, startWorld } from "../src/kingdom/world";
const buttons = (page: Page) => (name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" }).first();
test("Start Redmarch against a chosen rival and keep both banners on reload", async ({
  page,
}) => {
  test.setTimeout(52000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const click = (name: string) => buttons(page)(name).click({ timeout: 9500 });
  await click("Kingdoms");
  await click("Customize");
  await click("Hobgoblins");
  await page.getByLabel("Rival faction").selectOption("elf");
  const dialog = page.getByRole("dialog", { name: "Customize campaign" });
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await page.screenshot({ path: ".cache/redSetup.jpg", quality: 94 });
  await click("Raise the banner");
  await click("Skip story");
  await expect(page.locator(".mapWard")).toHaveAttribute(
    "data-kit",
    "redmarch",
    { timeout: 13000 },
  );
  await click("Explore in 3D");
  await expect(page.locator("canvas[data-valley=ready]")).toHaveAttribute(
    "data-city",
    "redmarch",
    { timeout: 12500 },
  );
  await click("Castle");
  await expect(page.locator(".capitalView canvas")).toHaveAttribute(
    "data-kit",
    "redmarch",
    { timeout: 12000 },
  );
  await page.reload();
  await click("Kingdoms");
  await click("Resume · Day 1");
  await click("Realm");
  await expect(page.locator(".houseBanner")).toContainText("Hobgoblins");
  await expect(page.locator(".tradition footer")).toContainText(
    "Rival · Elves",
  );
  await expect(buttons(page)(/War drums/)).toBeDisabled();
  expect(errors).toEqual([]);
});
for (const width of [1366, 390])
  test(
    "Preview the two paths and commit to the lancers at " + width,
    async ({ page }) => {
      test.setTimeout(48000);
      const w = startWorld(0, false, false, "hobgoblin"),
        book = emptyBook(),
        p = w.sides[0];
      p.built = [0, 8];
      p.upgrades = { 0: 1, 8: 1 };
      p.society!.charge = 12;
      p.society!.science = 9;
      book.games[0] = w;
      await page.setViewportSize({ width, height: width === 390 ? 844 : 818 });
      await seedWorld(page, book);
      const button = buttons(page);
      const click = (name: string | RegExp) =>
        button(name).click({ timeout: 8500 });
      await click("Kingdoms");
      await click("Resume · Day 1");
      await click("Realm");
      const panel = page.locator(".tradition");
      await expect(panel).toContainText("12 glory");
      await panel.scrollIntoViewIfNeeded();
      expect(
        await panel
          .locator("header")
          .evaluate((el) => el.scrollHeight <= el.clientHeight + 1),
      ).toBe(true);
      await page.waitForTimeout(500);
      await page.screenshot({
        path: ".cache/redRealm" + width + ".jpg",
        quality: 96,
      });
      expect(
        await page
          .locator(".civic")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
      await click("Choose Tribute office");
      await click("Cancel");
      await expect(panel).toContainText("12 glory");
      await click("Choose Red lancers");
      await click("Commit to Red lancers");
      await expect(panel).toContainText("6 glory");
      await expect(panel).toContainText("Requires Stables II");
      await expect(page.locator(".studies")).toContainText("4 knowledge");
      await expect(panel).not.toContainText("Tribute office");
      await click(/War drums/);
      await expect(panel).toContainText("0 glory");
      await page.reload();
      await click("Kingdoms");
      await click("Resume · Day 1");
      await click("Realm");
      await expect(panel).toContainText("Red lancers I");
      await expect(panel).toContainText("0 glory");
      await expect(button("Used today")).toBeDisabled();
    },
  );

test("Lancers and drums appear over the correct companies in a real fight", async ({
  page,
}) => {
  const w = startWorld(0, false, false, "hobgoblin"),
    book = emptyBook(),
    p = w.sides[0];
  p.built = [8];
  p.society!.tradition = { path: "martial", rank: 1 };
  p.society!.until = 4;
  w.pending = { type: "neutral", attacker: 0, at: 0 };
  book.games[0] = w;
  await seedWorld(page, book);
  const click = async (name: string) =>
    buttons(page)(name).click({ timeout: 9500 });
  await click("Kingdoms");
  await click("Resume · Day 1");
  await expect(page.locator(".arena")).toBeVisible({ timeout: 16000 });
  await expect(page.locator(".effects .might").first()).toBeVisible();
  await expect(page.locator(".effects .weak").first()).toBeVisible();
  await page.screenshot({ path: ".cache/redFight.jpg", quality: 94 });
});
