import { test, expect } from "@playwright/test";
import { trade, convoyPace } from "../src/kingdom/warfare";
import { seedWorld } from "./seedKingdom";
import { emptyBook, startWorld } from "../src/kingdom/world";
for (const width of [1366, 390])
  test(
    "Rebuild a raided freight house over two mornings at " + width,
    async ({ page }) => {
      test.setTimeout(80000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const w = startWorld(0, false, false, undefined, "Highroad", 2, true);
      const id = w.opening!.payroll,
        site = w.map[id],
        book = emptyBook();
      Object.assign(site, { owner: 0, repairsUntil: 3, scorchedOn: 1 });
      book.games[0] = w;
      await page.setViewportSize({ width, height: width === 390 ? 844 : 818 });
      await seedWorld(page, book);
      const click = async (name: string | RegExp) =>
        page
          .getByRole("button", { name, exact: typeof name === "string" })
          .first()
          .click({ timeout: 9500 });
      const canvas = page.locator("canvas[data-valley=ready]");
      const pin = page.locator('[data-valley-pin="' + id + '"][data-estate]');
      async function enter(day: number) {
        await click("Kingdoms");
        await click("Resume · Day " + day);
        await click("Explore in 3D");
        await expect(canvas).toBeVisible({ timeout: 12000 });
      }
      async function inspect(stage: string) {
        await expect(pin).toHaveAttribute("data-estate", stage, {
          timeout: 15500,
        });
        await expect(pin).toHaveAttribute("data-supply", "linked");
        const meter = page.locator(".valleyMap .rideMeter"),
          before = await meter.innerText();
        await click("Travel guide");
        await click(/^Estates/);
        const item = page.locator('button[data-place-id="' + id + '"]');
        await expect(item).toContainText("Ashwing struck day 1");
        await expect(item).toContainText("Supplied");
        await item.click();
        await expect(page.locator(".mapStatus")).toContainText(
          stage === "restored" ? "Rebuilt day 3" : "Ready day 3",
        );
        await expect(meter).toHaveText(before);
        await page.waitForTimeout(780);
        await page.screenshot({
          path: ".cache/yard" + stage + width + ".jpg",
          quality: 94,
        });
      }
      await enter(1);
      await inspect("ruins");
      await click("End turn");
      await expect(pin).toHaveAttribute("data-estate", "framing", {
        timeout: 15500,
      });
      await page.waitForTimeout(550);
      await page.reload();
      await enter(2);
      await inspect("framing");
      await click("End turn");
      await inspect("restored");
      expect(errors).toEqual([]);
    },
  );

test("Find the blockade cutting off a second estate without riding", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "Highroad", 2, true),
    gold = w.opening!.payroll,
    book = emptyBook();
  w.map[gold].owner = 0;
  w.map[19].owner = 0;
  w.sides[0].seen.push(19);
  w.sides[1].position = gold;
  book.games[0] = w;
  await page.setViewportSize({ width: 1366, height: 818 });
  await seedWorld(page, book);
  const click = (name: string | RegExp) =>
    page
      .getByRole("button", { name, exact: typeof name === "string" })
      .first()
      .click({ timeout: 8500 });
  await click("Kingdoms");
  await click("Resume · Day 1");
  await click("Explore in 3D");
  const canvas = page.locator("canvas[data-valley=ready]");
  await expect(canvas).toHaveAttribute("data-freight", "0", { timeout: 12000 });
  const meter = page.locator(".valleyMap .rideMeter"),
    before = await meter.innerText();
  await click("Travel guide");
  await click(/^Estates/);
  const item = page.locator('button[data-place-id="19"]');
  await expect(item).toContainText("Supply cut");
  await item.click();
  await page.waitForTimeout(770);
  await page.screenshot({ path: ".cache/yardcut.jpg", quality: 94 });
  await click("Find blockade");
  await expect(
    page.locator('[data-valley-pin="' + gold + '"][data-estate]'),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(meter).toHaveText(before);
});

test("The last leg unloads at the gate and leaves the next morning", async ({
  page,
}) => {
  test.setTimeout(50000);
  const w = startWorld(0, false, false, undefined, "Highroad", 2, true),
    gold = w.opening!.payroll,
    book = emptyBook();
  w.map[gold].owner = 0;
  trade(
    w,
    () => false,
    () => {},
  );
  const shipment = w.convoys!.find((c) => !c.side)!;
  while (shipment.road.length > convoyPace)
    shipment.position = shipment.road.shift()!;
  book.games[0] = w;
  await page.setViewportSize({ width: 1366, height: 818 });
  await seedWorld(page, book);
  const click = (name: string) =>
    page
      .getByRole("button", { name, exact: true })
      .first()
      .click({ timeout: 8500 });
  await click("Kingdoms");
  await click("Resume · Day 1");
  await click("Explore in 3D");
  const canvas = page.locator("canvas[data-valley=ready]");
  await expect(canvas).toBeVisible({ timeout: 12000 });
  await click("Find home castle");
  await click("End turn");
  await expect(canvas).toHaveAttribute("data-unloading", String(gold), {
    timeout: 13000,
  });
  await expect(
    page.getByRole("button", { name: "Find supply caravan" }),
  ).toHaveCount(0);
  await click("Find home castle");
  await expect(page.locator(".mapStatus")).toContainText(
    "delivered 220 gold and 4 ore",
  );
  await page.waitForTimeout(1400);
  await page.screenshot({ path: ".cache/yardcargo.jpg", quality: 95 });
  await click("End turn");
  await expect(canvas).not.toHaveAttribute("data-unloading", String(gold), {
    timeout: 13000,
  });
  await expect(canvas).toBeVisible();
});

test("Keep a two-day march across town planning, another preview and a saved night", async ({
  page,
}) => {
  test.setTimeout(52000);
  const w = startWorld(0, false, false, undefined, "Highroad", 2, true),
    gold = w.opening!.payroll,
    book = emptyBook();
  w.map[gold].owner = 0;
  w.map[19].owner = 0;
  w.sides[0].seen.push(19);
  book.games[0] = w;
  const click = (name: string | RegExp) =>
    page
      .getByRole("button", { name, exact: typeof name === "string" })
      .first()
      .click({ timeout: 8000 });
  await page.setViewportSize({ width: 1366, height: 818 });
  await seedWorld(page, book);
  const enter = async () => {
    await click("Kingdoms");
    await click("Resume · Day 1");
    await click("Explore in 3D");
    await expect(page.locator("canvas[data-valley=ready]")).toBeVisible({
      timeout: 12000,
    });
  };
  await enter();
  const status = page.locator(".valleyMap .mapStatus");
  await click("Travel guide");
  await click(/^Estates/);
  await page.locator('button[data-place-id="19"]').click();
  await expect(status).toContainText("today · Day 2");
  await expect(page.locator(".marchCamp")).toHaveText("Night 1");
  await click("Ride on");
  await expect(status).toContainText("Wait for dawn", { timeout: 8500 });
  await click("Manage buildings");
  await click("Back to valley");
  await click("Find home castle");
  await click("Resume route");
  await expect(status).toContainText("Wait for dawn");
  await page.waitForTimeout(750);
  await page.screenshot({ path: ".cache/yardmarch.jpg", quality: 94 });
  await page.reload();
  await enter();
  await expect(status).toContainText("Wait for dawn");
  await click("End turn");
  await expect(status.getByRole("button", { name: "Confirm" })).toBeEnabled({
    timeout: 15000,
  });
  await click("Confirm");
  await expect(status).toContainText("Drag to pan");
  await expect(
    page.locator('[data-valley-pin="19"][data-estate]'),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".marchCamp")).toHaveCount(0);
  await click("Painted map");
  await expect(page.locator(".standardBearer").first()).toHaveAttribute(
    "data-location",
    "19",
  );
});
