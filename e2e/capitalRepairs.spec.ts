import { test, expect } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { startWorld, emptyBook } from "../src/kingdom/world";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { home } from "../src/kingdom/realms";
import { repairCapital } from "../src/kingdom/capitalRepairs";

function city() {
  const book = emptyBook(),
    w = startWorld(0, false, false, "human");
  book.games[0] = w;
  w.sides[0].built = [0, 2, 3, 6, 7, 8];
  w.sides[0].castleTier = 3;
  w.sides[0].upgrades = { 6: 3, 8: 2 };
  repairCapital(w, 0);
  return book;
}
for (const width of [1366, 390])
  test(
    "Rebuild a breached wall and district through two dawns at " + width,
    async ({ page }) => {
      test.setTimeout(52000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width, height: width === 390 ? 844 : 818 });
      await seedWorld(page, city());
      const click = (name: string) =>
        page
          .getByRole("button", { name, exact: true })
          .first()
          .click({ timeout: 8000 });
      for (const name of ["Kingdoms", "Resume · Day 1", "Castle"])
        await click(name);
      const wall = page.locator('[data-plot="6"]'),
        district = page.locator('[data-plot="8"]');
      for (const days of [2, 1, 0]) {
        for (const button of [wall, district]) {
          await expect(button).toHaveAttribute(
            "data-state",
            days ? "repair" : "built",
            { timeout: 12000 },
          );
          if (days) await expect(button).toContainText(days + "d");
        }
        await expect(page.locator(".plotTags")).toBeVisible();
        await page.waitForTimeout(770);
        await page.screenshot({
          path: ".cache/recovery" + width + "-" + days + ".jpg",
          quality: 94,
        });
        if (days) {
          await district.click({ timeout: 3800 });
          await expect(page.locator(".plotInfo")).toContainText(
            "Services continue.",
          );
          await click("Close plot");
          await click("End turn");
        }
      }
      expect(errors).toEqual([]);
    },
  );
test("The valley shows repairs beside the capital order book", async ({
  page,
}) => {
  const book = city();
  await seedWorld(page, book);
  for (const name of [
    "Kingdoms",
    "Resume · Day 1",
    "Explore in 3D",
    "Find home castle",
    "Build here",
    "Inspect plot · Ramparts",
  ]) {
    await page
      .getByRole("button", { name, exact: true })
      .first()
      .click({ timeout: 10000 });
  }
  await expect(page.locator(".cityOrders")).toContainText("Siege damage");
  await page.waitForTimeout(900);
  await page.screenshot({ path: ".cache/recovery-valley.jpg", quality: 94 });
});

for (const fallback of [false, true])
  test(
    "Reinforce a timber keep under repairs with " +
      (fallback ? "painted art" : "3D"),
    async ({ page }) => {
      const book = emptyBook(),
        w = startWorld(0, false, false, "human");
      book.games[0] = w;
      w.sides[0].built = [2, 5];
      w.sides[0].work = { id: 9, ready: 5 };
      repairCapital(w, 0);
      if (fallback)
        await page.addInitScript(() => {
          const context = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (
            this: HTMLCanvasElement,
            type: string,
            ...args: unknown[]
          ) {
            return type.startsWith("webgl")
              ? null
              : Reflect.apply(context, this, [type, ...args]);
          } as typeof context;
        });
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await seedWorld(page, book);
      const click = (name: string) =>
        page
          .getByRole("button", { name, exact: true })
          .first()
          .click({ timeout: 8000 });
      for (const name of ["Kingdoms", "Resume · Day 1", "Castle"])
        await click(name);
      for (const days of [2, 1]) {
        const lot = page.locator('[data-plot="2"]');
        await expect(lot).toBeVisible({ timeout: 10000 });
        await expect(page.locator(".gateRecovery")).toContainText(
          "Repairs " + days + "d",
        );
        await page.waitForTimeout(740);
        await page.screenshot({
          path: ".cache/keep-" + (fallback ? "art" : "3d") + days + ".jpg",
          quality: 94,
        });
        await click("End turn");
        await expect(lot).not.toContainText(days + "d", { timeout: 12000 });
      }
      await expect(page.locator(".gateRecovery")).toHaveCount(0);
      expect(errors).toEqual([]);
    },
  );

for (const width of [1366, 390])
  test(
    "Concurrent Epic repairs survive a reload at " + width,
    async ({ page }) => {
      test.setTimeout(67000);
      const w = newCampaign(0, "epic", false, "Gatehouse"),
        book = emptyBook();
      w.day = 3;
      w.seenScenes = [0, 1, 2];
      w.sides[0].built = [6, 7, 8];
      w.sides[0].seen.push(15, 28);
      for (const id of [15, 28]) {
        expect(w.map[id].kind).toBe("V");
        Object.assign(w.map[id], { owner: 0, repairsUntil: id === 15 ? 5 : 4 });
      }
      repairCapital(w, 0);
      book.games[0] = w;
      book.last = 0;
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width, height: 844 });
      await seedWorld(page, book);
      const click = (name: RegExp | string) =>
        page
          .getByRole("button", { name, exact: typeof name === "string" })
          .first()
          .click({ timeout: 10000 });
      const pin = (at: number) =>
        page.locator('[data-valley-pin="' + at + '"]');
      for (const day of [3, 4, 5]) {
        if (day !== 4) {
          await page.reload();
          await click(/^Continue ·/);
          await click("Explore in 3D");
        }
        await expect(pin(15)).toHaveAttribute(
          "data-estate",
          day === 3 ? "ruins" : day === 4 ? "framing" : "restored",
          { timeout: 16000 },
        );
        await expect(pin(28)).toHaveAttribute(
          "data-estate",
          day === 3 ? "framing" : "restored",
        );
        if (day === 5)
          await expect(pin(home[0])).not.toHaveAttribute("data-repair");
        else
          await expect(pin(home[0])).toHaveAttribute(
            "data-repair",
            String(5 - day),
          );
        await expect(page.locator("canvas[data-valley=ready]")).toBeVisible({
          timeout: 14000,
        });
        if (day === 3) {
          await click("Find home castle");
          await page.waitForTimeout(1200);
        }
        if (day === 4 || day === 5) {
          await click("Travel guide");
          await click(/^Estates/);
          const report = page.locator('[data-place-id="15"]');
          await expect(report).toContainText(
            day === 4 ? "Raising the hall" : "Crown of the Ford",
          );
          await expect(page.locator('[data-place-id="28"]')).toContainText(
            "Crown of the Ford",
          );
          await report.click();
        }
        if (day !== 5) {
          await click("End turn");
          // Wait for the opposing courts' turn and the new map before reloading.
          await expect(pin(15)).toHaveAttribute(
            "data-estate",
            day === 3 ? "framing" : "restored",
            { timeout: 16000 },
          );
        }
      }
      expect(errors).toEqual([]);
    },
  );

for (const width of [1366, 390])
  test(
    "Rehearse the three stages without a campaign at " + width,
    async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width, height: 844 });
      let kits = 0;
      page.on("request", (r) => {
        if (r.url().endsWith("/atlas/ironhold.glb")) kits++;
      });
      await page.goto("/#repairs");
      const click = (name: string) =>
        page
          .getByRole("button", { name, exact: true })
          .first()
          .click({ timeout: 8000 });
      await expect(
        page.getByRole("heading", { name: "After the siege" }),
      ).toBeVisible();
      for (const [index, name] of [
        "Ruins",
        "Scaffolding",
        "Restored",
      ].entries()) {
        await click(name);
        await expect(page.locator("canvas[data-valley=ready]")).toBeVisible({
          timeout: 14000,
        });
        await page.waitForTimeout(930);
        await page.screenshot({
          path: ".cache/repairTour" + width + "-" + index + ".jpg",
          quality: 95,
        });
      }
      expect(kits).toBe(1);
      await click("Copperhall");
      await click("Timber");
      await click("Ruins");
      await expect(page.getByText(/barracks lost/)).toBeVisible();
      await expect(
        page.locator('canvas[data-plots="9,0,2,3,5"]'),
      ).toBeVisible();
      await click("Town memorials →");
      await expect(page).toHaveURL(/#memorials$/);
      await click("Capital repairs →");
      await expect(page).toHaveURL(/#repairs$/);
      await click("← Main menu");
      await expect(
        page.getByRole("button", { name: "Kingdoms", exact: true }),
      ).toBeVisible();
      expect(errors).toEqual([]);
    },
  );
