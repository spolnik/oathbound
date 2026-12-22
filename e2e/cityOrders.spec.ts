import { test, expect, type Page } from "@playwright/test";
import { emptyBook, startWorld } from "../src/kingdom/world";
import { seedWorld } from "./seedKingdom";
import { buildings } from "../src/kingdom/town";

const buttons = (page: Page) => (name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
const errorsOn = (page: Page) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  return errors;
};
async function enter(page: Page, day = 1) {
  const button = buttons(page);
  await button("Kingdoms").click();
  await button("Resume · Day " + day).click();
  await button("Explore in 3D").click();
  await expect(page.locator(".valleyWindow canvas")).toHaveAttribute(
    "data-city",
    "ironhold",
    { timeout: 15000 },
  );
}

for (const width of [1366, 390])
  test(
    "Build in the valley, resume the site and finish on day two at " + width,
    async ({ page }, info) => {
      test.setTimeout(80000);
      const errors = errorsOn(page);
      await page.setViewportSize({ width, height: width === 390 ? 844 : 818 });
      const book = emptyBook();
      book.games[0] = startWorld(0);
      await seedWorld(page, book);
      await enter(page);
      const button = buttons(page),
        click = (s: string | RegExp) => button(s).click({ timeout: 8000 });
      const canvas = page.locator(".valleyWindow canvas"),
        panel = page.locator(".cityOrders");
      const points = page.locator(".valleyMap .rideMeter"),
        before = await points.innerText();
      await click("Find home castle");
      await click("Build here");
      await expect(page.locator("[data-city-lot]")).toHaveCount(10);
      await expect(canvas).toHaveAttribute("data-plots", "9");
      await page.waitForTimeout(720);
      for (const id of [...buildings.keys(), 9]) {
        const pin = page.locator('[data-city-lot="' + id + '"]');
        await expect(pin).toBeInViewport();
        expect(
          await pin.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return el.contains(
              document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
            );
          }),
        ).toBe(true);
      }
      await page.screenshot({ path: info.outputPath("construction.jpg") });
      await click("Inspect plot · Town hall");
      await click("Preview in 3D");
      await expect(canvas).toHaveAttribute("data-blueprint", "0");
      await expect(canvas).toHaveAttribute("data-plots", "9");
      await expect(button(/^Build Town hall/)).toBeInViewport();
      await click("Turn right");
      await click("Hide preview");
      await expect(canvas).not.toHaveAttribute("data-blueprint", "0");
      await click("Preview in 3D");
      await click(/^Build Town hall/);
      await expect(canvas).toHaveAttribute("data-plots", "9,0");
      await expect(panel).toContainText("2 days left");
      await expect(panel).toContainText("Ready day 3");
      await expect(panel.locator(".primary")).toHaveCount(0);
      await click("All plots");
      await expect(page.locator('[data-city-lot="0"]')).toHaveAttribute(
        "data-status",
        "work",
      );
      await click("Inspect plot · Blacksmith");
      await expect(panel).toContainText("Builders busy");
      await expect(button(/^Build Blacksmith/)).toBeDisabled();
      await click("Back to valley");
      await expect(points).toHaveText(before);
      await page.reload();
      await enter(page);
      await click("Manage buildings");
      await expect(panel).toContainText("2 days left");
      await click("Inspect plot · Town hall");
      await click("Finish tomorrow · 65 gold");
      await expect(panel).toContainText("Ready day 2");
      await click("End turn");
      await expect(panel).toContainText("In service", { timeout: 13000 });
      await expect(panel).toContainText("Requires Reinforced keep");
      await expect(canvas).toHaveAttribute("data-city-plot", "0");
      await click("Inspect Town hall");
      await expect(page.locator(".workshopBook")).toContainText("In service");
      await click("Close workshops");
      await click("Back to valley");
      await click("Enter castle");
      await expect(page.locator('[data-plot="0"]')).toHaveAttribute(
        "data-state",
        "built",
      );
      expect(errors).toEqual([]);
    },
  );

test("Inspect the roof, preview and upgrade the valley keep, then order a tier II workshop", async ({
  page,
}, info) => {
  test.setTimeout(85000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const errors = errorsOn(page),
    book = emptyBook(),
    w = startWorld(0),
    p = w.sides[0];
  p.built = [...buildings.keys()];
  p.save.gold = 4000;
  p.wood = p.stone = 60;
  book.games[0] = w;
  await seedWorld(page, book);
  await enter(page);
  const button = buttons(page),
    click = (s: string | RegExp) => button(s).click({ timeout: 8500 });
  const canvas = page.locator(".valleyWindow canvas"),
    panel = page.locator(".cityOrders");
  await click("Manage buildings");
  await expect(canvas).toHaveAttribute("data-city-plot", "9");
  await page.waitForTimeout(180);
  const box = (await canvas.boundingBox())!;
  await canvas.click({
    position: { x: box.width * 0.5, y: box.height * 0.32 },
  });
  await expect(button("All plots")).toBeVisible();
  await click("Preview in 3D");
  await expect(canvas).toHaveAttribute("data-blueprint", "9");
  await click(/^Upgrade Reinforced keep/);
  await expect(panel).toContainText("Ready day 6");
  await expect(panel).not.toContainText("Finish tomorrow");
  await page.waitForTimeout(700);
  await page.screenshot({ path: info.outputPath("keep.jpg") });
  for (let day = 2; day <= 6; day++) {
    await click("End turn");
    await expect(page.locator(".cityHead")).toContainText("Day " + day, {
      timeout: 14500,
    });
  }
  await expect(panel).toContainText("Reinforced keep");
  await click("All plots");
  await click("Inspect plot · Town hall");
  await expect(panel).toContainText("+180 gold");
  await click("Inspect Town hall");
  await page
    .locator(".workshopBook")
    .getByRole("button", { name: /Reinforced/ })
    .click();
  await page
    .locator(".workshopBook")
    .getByRole("button", { name: /Upgrade Town hall/ })
    .click();
  await expect(panel).toContainText("Ready day 8");
  await expect(canvas).toHaveAttribute("data-city-plot", "0");
  expect(errors).toEqual([]);
});

for (const [phase, moves] of [
  ["morning", 2],
  ["dusk", 0.54],
  ["night", 0],
] as const)
  test(
    "Valley lighting follows the campaign march at " + phase,
    async ({ page }) => {
      const errors = errorsOn(page);
      const book = emptyBook(),
        w = startWorld(0);
      w.sides[0].moves = moves;
      w.sides[0].built = [0, 1, 2, 4, 5, 6];
      w.sides[0].seen = w.map.map((_, i) => i);
      book.games[0] = w;
      await page.setViewportSize({ width: 1366, height: 818 });
      await seedWorld(page, book);
      await enter(page);
      const canvas = page.locator(".valleyWindow canvas");
      await expect(canvas).toHaveAttribute("data-phase", phase);
      await page.waitForTimeout(900);
      await page
        .locator(".valleyWindow")
        .screenshot({ path: ".cache/valley-" + phase + ".jpg", quality: 95 });
      expect(errors).toEqual([]);
    },
  );
