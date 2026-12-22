import { test, expect } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { boardFor, isTravelPoint } from "../src/kingdom/land";
import {
  emptyBook,
  locationName,
  makeBattle,
  settle,
} from "../src/kingdom/world";
import { landmarks } from "../src/kingdom/renown";
import { xpAtLevel } from "../src/game";
for (const venue of [-1, 0, 1, 7])
  test("Grand hex combat at landmark " + venue, async ({ page }) => {
    test.setTimeout(95000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const w = newCampaign(0, "grand", false, "Ember"),
      lord = w.sides[0];
    for (const id of lord.save.team)
      lord.save.xp[id] = xpAtLevel(lord.save, 45);
    const at =
      venue === -1
        ? [...boardFor(w).extras].find(([, v]) => v.kind === "P")![0]
        : landmarks(0)[venue];
    w.pending = {
      type: "neutral",
      attacker: 0,
      at,
      ...(venue === -1
        ? {}
        : { trial: { venue, step: venue === 1 ? 100 : 1 } }),
    };
    const book = emptyBook();
    book.games[0] = w;
    book.last = 0;
    await seedWorld(page, book);
    await page.evaluate(() => {
      localStorage.setItem("oathbound.autoBattle", "off");
      localStorage.setItem("oathbound.battleSpeed", "4");
    });
    await page.reload();
    await page
      .getByRole("button", { name: /^Continue ·/ })
      .first()
      .click();
    const move = page.getByRole("button", { name: "Move", exact: true });
    await expect(move).toBeVisible({ timeout: 26000 });
    if ((await move.getAttribute("aria-pressed")) !== "true")
      await move.click();
    await expect(page.locator(".hexMount")).toBeAttached();
    if (venue === -1)
      await expect(
        page.locator(".hexTarget[data-storm=true]").first(),
      ).toBeVisible();
    if (venue === 0 || venue === 1) {
      const rune = page.locator(".runeOrder");
      await expect(rune).toContainText(venue === 0 ? "Hold B4" : "Hold D4");
      await expect(rune).toContainText("2 turns");
    }
    await page.waitForTimeout(500);
    await page.screenshot({ path: ".cache/fieldCampaign" + venue + ".jpg" });
    if (venue === 0) {
      await page.getByRole("button", { name: "Move Rowan to rune B4" }).click();
      await expect(page.locator(".runeOrder b")).toHaveText("Allied");
      await expect(page.locator(".orderHeader h2")).toHaveText("Rowan");
    }
    await page.getByRole("switch", { name: "Auto battle" }).click();
    await expect(page.locator(".result")).toContainText("Victory", {
      timeout: 48000,
    });
    await page.getByRole("button", { name: "Return to map" }).click();
    await page.reload();
    await page
      .getByRole("button", { name: /^Continue ·/ })
      .first()
      .click();
    await expect(
      page.locator(".atlasStage canvas[data-terrain=ready]"),
    ).toBeVisible({ timeout: 20000 });
    expect(errors).toEqual([]);
  });

test("Tower rune moves between flanks and stays legible in portrait mode", async ({
  page,
}) => {
  test.setTimeout(80000);
  const w = newCampaign(0, "epic", false, "Ember"),
    save = w.sides[0].save;
  for (const id of save.team) save.xp[id] = xpAtLevel(save, 20);
  w.renown![0].floor = 49;
  w.renown![0].discovered.push(0);
  w.pending = {
    type: "neutral",
    attacker: 0,
    at: landmarks(0)[0],
    trial: { venue: 0, step: 50 },
  };
  const book = emptyBook();
  book.games[0] = w;
  book.last = 0;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seedWorld(page, book);
  await page.evaluate(() => {
    localStorage.setItem("oathbound.autoBattle", "off");
    localStorage.setItem("oathbound.battleSpeed", "4");
  });
  await page.reload();
  await page
    .getByRole("button", { name: /^Continue ·/ })
    .first()
    .click();
  const hud = page.locator(".runeOrder");
  await expect(hud).toContainText("Hold D4", { timeout: 30000 });
  await expect(hud).toContainText("Shield");
  await expect(page.locator(".battleLoading")).toHaveCount(0, {
    timeout: 30000,
  });
  await page.screenshot({ path: ".cache/Spire390.jpg" });
  await page.getByRole("button", { name: "Portraits", exact: true }).click();
  await expect(page.locator('.hexFallback [data-rune="Rime"]')).toHaveAttribute(
    "aria-label",
    /D4.*Rime rune/,
  );
  await page.getByRole("switch", { name: "Auto battle" }).click();
  await expect(hud).toContainText("end of R5", { timeout: 30000 });
  await page.getByRole("switch", { name: "Auto battle" }).click();
  await expect(page.locator('.hexFallback [data-rune="Rime"]')).toHaveAttribute(
    "aria-label",
    /B[2-7].*Rime rune/,
    { timeout: 10000 },
  );
});

test("War chronicle opens after an interception on open ground", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const w = newCampaign(0, "grand", false, "Irongate"),
    b = boardFor(w);
  const at = Array.from(b.ids).find(
    (id) => id >= w.map.length && isTravelPoint(b, id) && !b.extras.has(id),
  )!;
  for (const p of w.sides.slice(0, 2)) p.position = at;
  w.pending = { type: "field", at, attacker: 0 };
  const f = makeBattle(w, w.pending);
  while (f.turn) f.advance();
  settle(w, f);
  const book = emptyBook();
  book.games[0] = w;
  book.last = 0;
  await seedWorld(page, book);
  await page.reload();
  await page
    .getByRole("button", { name: /^Continue ·/ })
    .first()
    .click();
  await page.locator(".newsRibbon").click({ timeout: 20000 });
  await expect(page.locator(".warHistory .rivalry").first()).toContainText(
    locationName(w, at),
  );
  expect(errors).toEqual([]);
});
