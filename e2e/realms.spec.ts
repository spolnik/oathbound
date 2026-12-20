import { test, expect, type Page } from "@playwright/test";
import { fresh, names, stages, chapters, scenery } from "../src/game";

for (const [chapter, id] of [
  [3, 51],
  [4, 55],
  [5, 59],
]) {
  test(
    chapters[chapter] + " has a faction gallery and a playable royal defense",
    async ({ page }, info) => {
      test.setTimeout(80000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const stage = chapter * 5 + 4;
      const save = fresh();
      save.team =
        chapter === 4
          ? [27, 38, 34, 36]
          : chapter === 3
            ? [21, 28, 19, 37]
            : [27, 37, 43, 40];
      save.roster.push(...save.team);
      save.xp.fill(2600);
      save.cleared = stage;
      await seedProfile(page, save);
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      const capture = async (name: string) =>
        page.screenshot({
          path: info.outputPath(name + ".jpg"),
          quality: 90,
          animations: "disabled",
          fullPage: true,
        });
      await page.reload();
      await button("Continue").click();
      await expect(
        page.getByText(stages[stage], { exact: true }),
      ).toBeVisible();
      await expect(
        page.locator(".foes").getByTitle(names[id], { exact: true }),
      ).toBeVisible();
      await expect(page.locator(".game")).toHaveCSS(
        "background-image",
        new RegExp(scenery[chapter] + ".webp"),
      );
      await page.evaluate(async (path) => {
        const img = new Image();
        img.src = "/" + path + ".webp";
        await img.decode();
      }, scenery[chapter]);
      await capture("court");
      await page.setViewportSize({ width: 390, height: 844 });
      await expect(button(chapters[chapter])).toBeInViewport();
      await capture("mobile-court");
      await button("Gallery").click();
      await page.getByLabel("Filter by faction").selectOption(String(chapter));
      const cards = page.locator(".archive .card");
      await expect(cards).toHaveCount(10);
      await page.getByRole("button", { name: /^Legendary/ }).click();
      await expect(cards).toHaveCount(2);
      await page.getByRole("button", { name: /Enemies/ }).click();
      await expect(cards).toHaveCount(chapter === 3 ? 3 : 4);
      await cards.filter({ hasText: names[id] }).click();
      await expect(page.locator(".fullKnight")).toBeVisible();
      await expect(page.locator(".bioHeader")).toContainText("Mythical");
      await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
      await capture("mobile-king");
      await page.setViewportSize({ width: 1366, height: 840 });
      await capture("king");
      await button("Campaign").click();
      await button("Begin battle").click();
      await expect(page.getByText("Preparing battlefield…")).toHaveCount(0, {
        timeout: 25000,
      });
      await expect(page.getByLabel("3D battlefield")).toBeVisible();
      await button("Pause").click();
      await expect(page.locator(".unitHud")).toHaveCount(8);
      await capture("royal-battle");
      expect(errors).toEqual([]);
    },
  );
}

async function seedProfile(page: Page, save: ReturnType<typeof fresh>) {
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).waitFor();
  await page.evaluate(async (data) => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const req = indexedDB.open("oathbound");
      req.onsuccess = () => resolve(req.result);
    });
    const tx = db.transaction("game", "readwrite");
    tx.objectStore("game").put({ data, revision: 1 }, "profile");
    await new Promise<void>((resolve) => (tx.oncomplete = () => resolve()));
    db.close();
  }, save);
}

test("a previous Winter Throne clear keeps Hard unlocked when resuming at chapter IV", async ({
  page,
}) => {
  const save = fresh();
  save.cleared = 15;
  save.xp = Array(18).fill(1500);
  await seedProfile(page, save);
  await page.reload();
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Continue").click();
  await expect(page.getByText(stages[15], { exact: true })).toBeVisible();
  await expect(page.getByText("Finish Normal to unlock Hard.")).toHaveCount(0);
  await button("Hard").click();
  await expect(button("Nightmare")).toBeDisabled();
  await page.reload();
  await button("Continue").click();
  await expect(button("Hard")).toHaveAttribute("aria-pressed", "true");
  await button("Normal").click();
  await expect(page.getByText(stages[15], { exact: true })).toBeVisible();
});
