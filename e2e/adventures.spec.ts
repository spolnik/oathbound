import { test, expect, type Page } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { playOut } from "./battle";
import { adventures } from "../src/kingdom/adventures";
import { embark, storeSortie } from "../src/kingdom/sorties";
import { emptyBook } from "../src/kingdom/world";
const click = (p: Page, name: string | RegExp) =>
  p.getByRole("button", { name, exact: typeof name === "string" }).click();
async function open(page: Page) {
  await click(page, "Kingdoms");
  await click(page, "Short adventures");
}
test("a borrowed company can reload a committed road, camp, finish a story and read it again", async ({
  page,
}) => {
  test.setTimeout(120000);
  const t = adventures[0];
  await seedWorld(
    page,
    storeSortie(emptyBook(), embark(t, t.captains[0], false, 313716)),
  );
  await open(page);
  await click(page, /Continue · Battle 1/);
  await click(page, "Begin battle");
  await expect(page.locator(".arena")).toBeVisible();
  await page.reload();
  await open(page);
  await expect(page.getByText(/Battle underway/)).toBeVisible();
  await click(page, /Continue · Battle 1/);
  await playOut(page);
  await click(page, "Continue journey");
  await expect(page.locator(".taleGifts")).toContainText("Ferrymen");
  await click(page, "Wild orchard");
  await expect(page.locator(".taleOrders")).toContainText("Charcoal burners");
  await click(page, "Begin battle");
  await playOut(page);
  await click(page, "Close results");
  await click(page, "Camp · Full heal");
  await expect(page.getByRole("button", { name: "Camp used" })).toBeDisabled();
  await click(page, "Begin battle");
  await playOut(page);
  await click(page, "Read the ending");
  await expect(page.getByText(t.endings[1])).toBeVisible();
  await expect(page.getByRole("img", { name: "2 of 3 seals" })).toBeVisible();
  await click(page, "Return to adventures");
  await page.reload();
  await open(page);
  await expect(page.getByText(/1 win · 1\/2 endings/)).toBeVisible();
  await click(page, "Wild orchard");
  await expect(page.getByText(t.endings[1])).toBeVisible();
});
test("small screens can browse every realm and resume a second captain without overwriting the ride", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await open(page);
  const fits = async () =>
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
  for (const t of adventures) {
    await page.locator(".taleList button").nth(t.chapter).click();
    await expect(page.getByRole("heading", { name: t.title })).toBeVisible();
    await fits();
  }
  await click(page, /Rhaz/);
  await click(page, /Iron oath/);
  await click(page, "Ride out");
  await click(page, "Flanks");
  await click(page, "Razor ridge");
  await expect(page.getByRole("button", { name: "No camp" })).toBeDisabled();
  await fits();
  await click(page, "Short adventures");
  await click(page, "Start over");
  await click(page, "Cancel");
  await click(page, "Kingdoms");
  await click(page, "Short adventures");
  await expect(page.locator(".taleCaptain")).toContainText("Rhaz");
  await click(page, /Continue · Battle 1/);
  await expect(page.getByRole("button", { name: "Flanks" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

for (const width of [1366, 390])
  test(
    "Plan a wounded company's siege and resume its custom deployment at " +
      width,
    async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const t = adventures[0];
      await page.setViewportSize({ width, height: width === 390 ? 844 : 818 });
      await seedWorld(
        page,
        storeSortie(emptyBook(), {
          ...embark(t, t.captains[0]),
          route: [0, 1],
          hp: [1, 0.65, 0.25, 1],
        }),
      );
      await open(page);
      await click(page, /Continue · Battle 3/);
      const plan = page.getByRole("dialog", { name: "Battle plan" });
      await expect(page.locator(".taleUnits")).toContainText("25% HP");
      await page.screenshot({
        path: ".cache/ride-" + width + ".jpg",
        fullPage: true,
      });
      await click(page, /Battle plan · Ram/);
      await expect(plan).toContainText("The hungry gate");
      await expect(plan).toContainText("Protect Elara for a seal");
      await expect(plan.locator(".planCompany")).toContainText("25%");
      await plan.getByRole("button", { name: /Catapult/ }).click();
      const chosen = plan.getByRole("button", { name: /A2 · Open/ });
      await plan.getByRole("button", { name: /A3 ·/ }).click();
      await chosen.click();
      const seat = plan.getByRole("button", { name: /A2 ·/ });
      const label = await seat.getAttribute("aria-label");
      expect(label).not.toContain("Open");
      expect(
        await plan.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThanOrEqual(1);
      await expect(plan.locator(".applyPlan")).toBeInViewport({ ratio: 1 });
      await expect(
        plan.locator(".planChoices button[aria-pressed=true]"),
      ).toHaveCount(1);
      await page.screenshot({
        path: ".cache/ride-plan-" + width + ".jpg",
        animations: "disabled",
      });
      await click(page, "Save battle plan");
      await expect(page.locator(".inspectPlan")).toContainText("Catapult");
      await page.reload();
      await open(page);
      await click(page, /Continue · Battle 3/);
      await click(page, /Battle plan · Catapult/);
      await expect(seat).toHaveAttribute("aria-label", label!);
      await plan.getByText("Flanks").click();
      await page.keyboard.press("Escape");
      await expect(page.locator(".taleUnits > div").first()).toContainText(
        "A2",
      );
      await expect(page.locator(".taleUnits > div").nth(2)).toContainText("E3");
      await click(page, "Begin battle");
      await expect(page.locator(".arena.inVault")).toBeVisible();
      await expect(page.locator(".battleLoading")).toHaveCount(0, {
        timeout: 16000,
      });
      expect(errors).toEqual([]);
    },
  );

test("Inspect the breath at Ashwing’s nest without changing the saved ride", async ({
  page,
}) => {
  const t = adventures[5];
  await seedWorld(
    page,
    storeSortie(emptyBook(), {
      ...embark(t, t.captains[1], true),
      route: [1, 0],
      hp: [0.6, 0.95, 0.25, 1],
    }),
  );
  await open(page);
  await click(page, /Continue · Battle 3/);
  await click(page, /Battle plan · Ashwing/);
  const plan = page.locator(".adventureTable");
  await expect(plan).toContainText("Ashwing’s nest");
  await expect(plan.locator(".planSurface button")).toHaveCount(0);
  await expect(
    plan.locator(".planHex[data-kind=danger]").first(),
  ).toBeVisible();
  await page.screenshot({ path: ".cache/ride-breath.jpg" });
  await click(page, "Back to journey");
  await expect(page.locator(".taleUnits")).toContainText("25% HP");
  await click(page, "Begin battle");
  await expect(page.locator(".arena.inVault")).toBeVisible();
});
