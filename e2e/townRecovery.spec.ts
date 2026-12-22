import { test, expect } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { emptyBook } from "../src/kingdom/world";
import { dedications, memorials } from "../src/kingdom/valleySites";

for (const [chapter, id] of [15, 16, 25, 17, 24, 74].entries()) {
  test("A village remembers · " + memorials[chapter], async ({ page }) => {
    test.setTimeout(80000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const w = newCampaign(chapter, "grand", false, "Gatehouse"),
      book = emptyBook();
    const width = chapter % 2 ? 390 : 1366;
    w.day = chapter ? 3 : 1;
    w.seenScenes = [0, 1, 2];
    w.sides[0].seen.push(id);
    expect(w.map[id].kind).toBe("V");
    Object.assign(w.map[id], { owner: 0, repairsUntil: 3 });
    if (!chapter) {
      w.sides[0].seen.push(28);
      Object.assign(w.map[28], { owner: 0, repairsUntil: 3 });
    }
    book.games[chapter] = w;
    book.last = chapter;
    await page.setViewportSize({ width, height: 844 });
    await seedWorld(page, book);
    const click = (name: RegExp | string) =>
      page
        .getByRole("button", { name, exact: typeof name === "string" })
        .first()
        .click({ timeout: 8000 });
    async function load() {
      await page.reload();
      await click(/^Continue ·/);
      await click("Explore in 3D");
      await expect(page.locator("canvas[data-valley=ready]")).toBeVisible({
        timeout: 12500,
      });
    }
    async function view(at: number, stage: string, line: string) {
      await expect(
        page.locator('[data-valley-pin="' + at + '"]'),
      ).toHaveAttribute("data-estate", stage, { timeout: 16000 });
      const meter = page.locator(".valleyMap .rideMeter"),
        before = await meter.innerText();
      await click("Travel guide");
      await click(/^Estates/);
      const item = page.locator('button[data-place-id="' + at + '"]');
      await expect(item).toContainText(line);
      if (stage === "restored")
        await expect(item).toContainText(dedications[chapter]);
      if (stage !== "restored")
        await expect(item).not.toContainText("Memorial");
      await item.click();
      await expect(page.locator(".mapStatus")).toContainText(line);
      await expect(meter).toHaveText(before);
      await page.waitForTimeout(920);
      await page.screenshot({
        path: ".cache/town-" + chapter + "-" + at + "-" + stage + ".jpg",
        quality: 96,
      });
    }
    await load();
    if (!chapter) {
      await view(id, "ruins", "Hall in ruins");
      await click("End turn");
      await view(id, "framing", "Raising the hall");
      await click("End turn");
      await expect(
        page.locator('[data-valley-pin="' + id + '"]'),
      ).toHaveAttribute("data-estate", "restored", { timeout: 16000 });
      await page.waitForTimeout(650);
      await load();
    }
    await view(id, "restored", memorials[chapter]);
    if (!chapter) {
      await view(28, "restored", memorials[0]);
      await expect(page.locator(".mapStatus")).toContainText("Arena");
    }
    expect(errors).toEqual([]);
  });
}

for (const width of [1366, 390])
  test(
    "Tour all six memorials and return to wonders without a campaign at " +
      width,
    async ({ page }) => {
      test.setTimeout(80000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/#memorials");
      const ready = page.locator("canvas[data-valley=ready]");
      await expect(ready).toBeVisible({ timeout: 15000 });
      const click = (name: RegExp | string) =>
        page.getByRole("button", { name }).first().click();
      for (const [chapter, name] of memorials.entries()) {
        await click(new RegExp(name));
        await expect(
          page.getByRole("button", { name: new RegExp(name) }),
        ).toHaveAttribute("aria-pressed", "true");
        if (!chapter) {
          await click("Ruins");
          await expect(page.getByText(/siege is over/)).toBeVisible();
          await click("Scaffolding");
          await expect(page.getByText(/One dawn after/)).toBeVisible();
          await click("Restored");
        }
        await expect(ready).toBeVisible();
        await page.waitForTimeout(630);
        await page.screenshot({
          path: ".cache/monument-" + chapter + "-" + width + ".jpg",
          quality: 95,
        });
      }
      await click("Turn right");
      await click("Center town");
      await click("Wonders of the river");
      await expect(
        page.getByRole("button", { name: "Challenge the court" }),
      ).toBeVisible();
      await click("Explore town memorials");
      await expect(ready).toBeVisible();
      await click("Main menu");
      await expect(
        page.getByRole("button", { name: "Kingdoms", exact: true }),
      ).toBeVisible();
      expect(await page.evaluate(() => location.hash)).toBe("");
      expect(errors).toEqual([]);
    },
  );
