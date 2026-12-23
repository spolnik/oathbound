import { test, expect, type Page } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { emptyBook, type World } from "../src/kingdom/world";
import { carryStory } from "../src/kingdom/dynasty";
import { decideOak } from "../src/kingdom/rowan";
import { recording } from "../src/kingdom/reading";
import { rowanLines, oakLetters } from "../src/kingdom/rowanLines";
async function resume(page: Page, w?: World) {
  if (w) {
    const book = emptyBook();
    book.games[w.chapter] = w;
    book.last = w.chapter;
    await seedWorld(page, book);
  }
  await page.reload();
  await page
    .getByRole("button", { name: /^Continue ·/ })
    .first()
    .click();
}
function errorsOn(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (m) => {
    if (
      m.type() === "error" ||
      /GL_INVALID|INVALID_(OPERATION|VALUE)|shader error/i.test(m.text())
    )
      errors.push(m.text().slice(0, 200));
  });
  return errors;
}
test("Three victories, two speakers, a theatre replay and a negotiated return", async ({
  page,
}) => {
  const errors = errorsOn(page);
  await page.goto("/#rowan");
  const stage = page.locator(".oakStage canvas");
  await expect(stage).toHaveAttribute("data-model", "blender", {
    timeout: 15000,
  });
  await expect(stage).toHaveCSS("opacity", "1");
  await page.screenshot({ path: ".cache/rowan-petition.jpg" });
  await page.getByText("Sign the timber writ").click();
  await expect(page.locator(".storyReader")).toHaveAttribute(
    "data-state",
    "speaking",
    { timeout: 9000 },
  );
  await expect(page.locator(".oakGear")).toContainText("Thornwake");
  await page.getByLabel("Pause narration").click();
  await page.getByLabel("Resume narration").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByText(/Hear Elara/).click();
  await expect(stage).toHaveAttribute("data-model", "blender", {
    timeout: 15000,
  });
  await expect(page.locator(".storyReader")).toHaveAttribute(
    "data-speaker",
    "3",
  );
  await expect(page.locator(".storyReader")).toHaveAttribute(
    "data-state",
    "speaking",
  );
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await expect(stage).toHaveCSS("opacity", "1");
  await page.screenshot({ path: ".cache/rowan-elara.jpg", fullPage: true });
  await page.getByText(/Pay reparations/).click();
  await expect(page.getByText("Terms at the gate")).toBeVisible();
  await page.getByLabel("Replay The three notches").click();
  await expect(page.getByText("Sign the timber writ")).toHaveCount(0);
  await page.getByText("Back to council").click();
  await page.getByText("Return to map").click();
  await expect(page.locator(".oakNotice")).toContainText("Terms at the gate");
  await page.locator(".oakNotice").click();
  await page.getByText("Exit trial").click();
  await expect(
    page.getByRole("button", { name: "Kingdoms", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
test("Day two petition, a change of heart and a reload preserve the Ironhold campaign", async ({
  page,
}) => {
  const errors = errorsOn(page);
  const w = newCampaign(0, "grand", false, "Ember");
  w.day = 2;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => localStorage.setItem("oathbound.sound", "0"));
  await resume(page, w);
  await page.locator(".oakNotice").click();
  await expect(page.locator(".oakPortrait")).toBeVisible();
  await expect(page.locator(".storyReader")).toHaveAttribute(
    "data-state",
    "silent",
  );
  await page.getByText("Sign the timber writ").click();
  await expect(page.locator(".oakParties")).not.toContainText(
    "Rebels · Rowan, Elara",
  );
  await resume(page);
  await expect(page.getByText("A bow across the gate")).toBeVisible();
  await page.getByText(/Pay reparations/).click();
  await page.getByText("Return to map").click();
  await resume(page);
  await expect(page.locator(".oakNotice")).toContainText("Terms at the gate");
  expect(errors).toEqual([]);
});
test("A pledge marks the actual sawmill", async ({ page }) => {
  await page.goto("/#rowan");
  await page.getByText("Seal the oak").click();
  await page.getByText(/Show Oakfell/).click();
  await expect(page.locator(".oakNotice")).toContainText("By day 5");
  await expect(
    page.locator(".warOrders .destination h2").first(),
  ).toContainText("Oakfell");
  await expect(
    page.locator(".roadBadge").filter({ hasText: "Seal" }),
  ).toBeVisible({ timeout: 12000 });
  await expect(page.locator(".sceneLoading.survey")).toHaveCount(0, {
    timeout: 15000,
  });
  await page.screenshot({ path: ".cache/rowan-mill.jpg" });
  await page.locator(".destination .royalAction").click();
  await expect(page.getByText("A door in the oak")).toBeVisible({
    timeout: 15000,
  });
  await page.getByText("Return to map").click();
  await expect(page.locator(".oakNotice")).toContainText("A door in the oak");
});
test("Rebel company fights to a conclusion on the tactical board", async ({
  page,
}) => {
  test.setTimeout(140000);
  const errors = errorsOn(page);
  await page.addInitScript(() =>
    localStorage.setItem("oathbound.battleSpeed", "4"),
  );
  await page.goto("/#rowan");
  await page.getByText("Sign the timber writ").click();
  await page.getByText("Fight at the west gate").click();
  await expect(page.locator(".arena")).toBeVisible({ timeout: 20000 });
  await expect(page.locator("canvas[data-auto]")).toBeVisible({
    timeout: 20000,
  });
  await expect(page.getByText("Preparing battlefield…")).toHaveCount(0, {
    timeout: 20000,
  });
  await expect(page.locator(".arena canvas[data-surface]")).toBeVisible({
    timeout: 20000,
  });
  await page.screenshot({ path: ".cache/rowan-battle.jpg" });
  await expect(page.locator(".oakCopy h1")).toHaveText(
    /The bow unstrung|A village charter/,
    { timeout: 95000 },
  );
  await page.screenshot({ path: ".cache/rowan-aftermath.jpg" });
  await page.getByText("Return to map").click();
  await expect(page.locator(".oakNotice")).toBeVisible();
  expect(errors).toEqual([]);
});
test("Rowan’s enclosure plays before the original dynasty letter", async ({
  page,
}) => {
  const w = newCampaign(0, "grand", false, "Ember");
  w.day = 2;
  decideOak(w, "writ");
  decideOak(w, "peace");
  w.winner = 0;
  const next = newCampaign(1, "grand", false, "Hazel");
  expect(carryStory(next, w, next.sides[0].save.team[0])).toBe(true);
  next.seenScenes = [];
  await resume(page, next);
  const story = page.getByRole("dialog", { name: "Campaign story" });
  await expect(story).toContainText(oakLetters.peace[0]);
  await expect(story.locator(".storyReader")).toHaveAttribute(
    "data-speaker",
    "1",
  );
  await story.getByText("Read the letter").click();
  await expect(story).toContainText("A letter from");
  await story.getByText("Read prologue").click();
  await expect(story).toContainText("A bell beneath the roots");
});
test("Every local recording decodes and contains sound", async ({ page }) => {
  await page.goto("/");
  const urls = [
    ...Object.values(rowanLines).flatMap(([actor, , quote, text]) => [
      recording(quote, actor),
      recording(text),
    ]),
    ...Object.values(oakLetters).flatMap(([, quote, text]) => [
      recording(quote, 1),
      recording(text),
    ]),
  ];
  expect(new Set(urls).size).toBe(46);
  expect(
    await page.evaluate(async (urls) => {
      const ctx = new OfflineAudioContext(1, 44100, 44100);
      for (const url of urls) {
        const buf = await ctx.decodeAudioData(
          await (await fetch(url)).arrayBuffer(),
        );
        if (
          buf.duration < 1 ||
          !buf.getChannelData(0).some((v) => Math.abs(v) > 0.05)
        )
          return url;
      }
      return "ok";
    }, urls),
  ).toBe("ok");
});

test("The fourth dawn brings Rowan to the gate without paying out timber", async ({
  page,
}) => {
  const w = newCampaign(0, "grand", false, "Ember");
  w.day = 2;
  decideOak(w, "pledge");
  w.day = 5;
  await resume(page, w);
  await page.locator(".endTurn").click();
  await expect(
    page.getByRole("heading", { name: "The fourth cut" }),
  ).toBeVisible({ timeout: 20000 });
  await page.getByText(/Pay reparations/).click();
  await page.getByText("Return to map").click();
  await expect(page.locator(".oakNotice")).toContainText("Terms at the gate");
});
test("A Blackwood victory delivers the answer to Rowan", async ({ page }) => {
  const w = newCampaign(0, "grand", false, "Ember");
  w.day = 2;
  decideOak(w, "writ");
  decideOak(w, "peace");
  w.winner = 0;
  const next = newCampaign(1, "grand", false, "Hazel");
  expect(carryStory(next, w, next.sides[0].save.team[0])).toBe(true);
  next.winner = 0;
  next.seenScenes = [0, 1, 2];
  const book = emptyBook();
  book.games[1] = next;
  book.last = 1;
  await seedWorld(page, book);
  await page.reload();
  await page.getByRole("button", { name: "Kingdoms", exact: true }).click();
  await page.getByRole("button", { name: "Blackwood", exact: true }).click();
  await page.getByRole("button", { name: "Dynasty", exact: true }).click();
  await page.getByText("Replay epilogue").click();
  const story = page.getByRole("dialog", { name: "Campaign story" });
  await story.getByText("Continue").click();
  await story.getByText("Read the reply").click();
  await story.getByText("Read the postscript").click();
  await expect(story).toContainText(oakLetters.peace[2]);
  await story.getByText("Close scene").click();
  await expect(story).toHaveCount(0);
});

test("Safe passage shows the company on the map and raises the roofs at Oakfell", async ({
  page,
}) => {
  test.setTimeout(95000);
  const errors = errorsOn(page);
  await page.goto("/#rowan");
  await page.getByText("Sign the timber writ").click();
  await page.getByText("Grant safe passage").click();
  await expect(page.locator(".oakGear")).toContainText("Thornwake");
  await expect(page.locator(".oakGear")).toContainText("Vesper");
  await expect(page.locator(".oakStage canvas")).toHaveAttribute(
    "data-model",
    "blender",
    { timeout: 15000 },
  );
  await expect(page.locator(".oakStage canvas")).toHaveCSS("opacity", "1");
  await page.screenshot({ path: ".cache/rowan-road.jpg", fullPage: true });
  await page.getByText(/Show Oakfell/).click();
  await expect(page.locator(".sceneLoading.survey")).toHaveCount(0, {
    timeout: 15000,
  });
  await page.locator(".destination .royalAction").click();
  await expect(page.locator(".endTurn")).toBeEnabled({ timeout: 15000 });
  await page.locator(".endTurn").click();
  await expect(page.locator(".greenCompany")).toContainText("Rowan", {
    timeout: 16000,
  });
  await expect(page.locator(".oakNotice")).toContainText("Returns day 6");
  await page.locator(".oakNotice").click();
  await expect(page.locator(".oakRoute [aria-current]")).toContainText("Day 3");
  await expect(page.locator(".oakActions")).toContainText(
    /Raiders defeated|Timber cart lost/,
  );
  await page.getByText(/Show Oakfell/).click();
  await page.locator(".endTurn").click();
  await expect(page.locator(".destination .oakNotice")).toContainText(
    "Rebuild now",
    { timeout: 18000 },
  );
  await expect(page.locator(".greenCompany")).toBeVisible();
  await page.screenshot({ path: ".cache/rowan-travel.jpg" });
  await page.locator(".oakNotice").click();
  await page.getByText(/Raise the roofs/).click();
  await page.getByText("Return to map").click();
  await expect(page.locator(".oakNotice")).toContainText("Under one roof");
  expect(errors).toEqual([]);
});

test("Examine the riders' weapons without changing their orders", async ({
  page,
}) => {
  test.setTimeout(80000);
  const errors = errorsOn(page);
  await page.goto("/#rowan");
  await page.getByText("Sign the timber writ").click();
  await page.getByText("Grant safe passage").click();
  const modal = page.getByRole("dialog", { name: "Company equipment" });
  for (const name of ["Thornwake", "Vesper"]) {
    if (name === "Vesper")
      await page.setViewportSize({ width: 390, height: 844 });
    await page
      .getByRole("button", { name: "Inspect " + name + " in 3D" })
      .click();
    const view = modal.locator("canvas");
    await expect(view).toHaveAttribute(
      "data-backend",
      /WebGPU|WebGL 2 fallback/,
      { timeout: 16000 },
    );
    await expect(view).toHaveAttribute("data-reveal", "ready", {
      timeout: 15000,
    });
    await expect(modal).toContainText(name);
    await modal.getByLabel("Rotate right").click();
    await expect
      .poll(() => modal.evaluate((el) => el.scrollWidth - el.clientWidth))
      .toBeLessThanOrEqual(1);
    await page.screenshot({ path: ".cache/rowan-" + name + ".jpg" });
    console.log(name, await view.getAttribute("data-backend"));
    if (name === "Vesper") await page.keyboard.press("Escape");
    else await modal.getByText("Close").click();
    await expect(modal).toHaveCount(0);
    await expect(page.locator(".oakRoute [aria-current]")).toContainText(
      "Day 2",
    );
  }
  expect(errors).toEqual([]);
});

test("A saved defection keeps Rowan out of Knights until the west gate reopens", async ({
  page,
}) => {
  test.setTimeout(110000);
  const errors = errorsOn(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const w = newCampaign(0, "grand", false, "Ember");
  w.day = 2;
  w.sides[0].save.gold = 800;
  await resume(page, w);
  await page.locator(".oakNotice").click();
  await page.getByText("Sign the timber writ").click();
  await page.getByText("Grant safe passage").click();
  await page.getByText(/Show Oakfell/).click();
  await expect(page.locator(".oakNotice")).toContainText("Returns day 6");
  await resume(page);
  const knights = page.getByRole("button", { name: "Knights", exact: true });
  await knights.click();
  await expect(page.locator(".rosterList")).toContainText("Elara");
  await expect(page.locator(".rosterList")).not.toContainText("Rowan");
  await resume(page);
  for (let day = 2; day < 6; day++) {
    await page.locator(".endTurn").click();
    if (day < 5) {
      await expect(page.locator(".oakNotice")).toContainText("Returns day 6", {
        timeout: 20000,
      });
      await page.locator(".oakNotice").click();
      await expect(page.locator(".oakTop")).toContainText("Day " + (day + 1));
      await page.getByText("Back to map").click();
    }
  }
  await expect(page.locator(".oakCopy h1")).toHaveText("The last cart", {
    timeout: 20000,
  });
  await expect(page.getByText("Grant safe passage")).toHaveCount(0);
  await page.getByText(/Pay reparations/).click();
  await page.getByText("Return to map").click();
  await knights.click();
  await expect(page.locator(".rosterList")).toContainText("Rowan");
  expect(errors).toEqual([]);
});

import { shareVictory } from "../src/kingdom/legacy";
import { endDay } from "../src/kingdom/world";
for (const width of [1440, 390])
  test("Elara's lantern road and replay at " + width, async ({ page }) => {
    const errors = errorsOn(page);
    await page.setViewportSize({ width, height: 900 });
    if (width === 390) await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/#elara");
    const council = page.locator(".oakCourt");
    await expect(council.locator("h1")).toHaveText("The bell without a tongue");
    await expect(council.locator(".oakName")).toContainText("Elara");
    if (width === 1440)
      await expect(council.locator("canvas")).toHaveAttribute(
        "data-model",
        "blender",
        { timeout: 15000 },
      );
    else {
      const portrait = council.locator(".oakPortrait");
      await expect(portrait).toHaveCSS("background-image", /knights\.webp/);
      const rect = await portrait.boundingBox();
      expect(rect!.height).toBeCloseTo(rect!.width, 0);
    }
    await page.waitForTimeout(600);
    await page.screenshot({
      path: ".cache/lamps" + width + ".jpg",
      fullPage: true,
    });
    await page.getByText("Take the lantern road").click();
    await expect(council.locator("h1")).toHaveText("The lantern road");
    await expect(council.locator(".oakRoute")).toContainText("Day 6–9");
    await page
      .getByRole("button", { name: "Replay The bell without a tongue" })
      .click();
    await expect(page.getByText("Take the lantern road")).toHaveCount(0);
    await page.getByText("Back to council").click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBeLessThan(2);
    await page.getByText("Show Lower Vale").click();
    await expect(page.locator(".destination h2").first()).toHaveText(
      "Lower Vale",
    );
    await expect(page.locator(".oakNotice")).toContainText("Returns day 10");
    await expect(page.locator(".greenCompany")).toContainText("Elara");
    expect(errors).toEqual([]);
  });

test("The overnight vigil survives a reload and opens the hospital only once", async ({
  page,
}) => {
  test.setTimeout(80000);
  const errors = errorsOn(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const w = newCampaign(0, "grand", false, "Ember");
  w.day = 2;
  const p = w.sides[0];
  for (let n = 0; n < 3; n++) shareVictory(p, p.save.team);
  decideOak(w, "writ");
  decideOak(w, "march");
  endDay(w);
  decideOak(w, "lantern");
  for (let n = 0; n < 3; n++) endDay(w);
  p.position = w.road!.seats[0];
  w.map[p.position].owner = 0;
  w.seenScenes = [0, 1, 2];
  await resume(page, w);
  await page.locator(".oakNotice").click();
  await page.getByText("Light the watchfire", { exact: true }).click();
  await expect(page.locator(".oakCopy h1")).toHaveText("One night under arms");
  await page.getByText("Back to map").click();
  await expect(page.locator(".oakNotice")).toContainText("Stand until dawn");
  await resume(page);
  await expect(page.locator(".oakNotice")).toContainText("Stand until dawn");
  await page.locator(".endTurn").click();
  await expect(page.locator(".oakCopy h1")).toHaveText("The house of lamps", {
    timeout: 17000,
  });
  await page.getByText("Show Lower Vale").click();
  await expect(page.locator(".loftNotice")).toContainText("Next treatment");
  await resume(page);
  await expect(page.locator(".loftNotice")).toBeVisible();
  await page.locator(".oakNotice").click();
  await page
    .getByRole("button", { name: "Replay One night under arms" })
    .click();
  await expect(
    page.getByText("Light the watchfire", { exact: true }),
  ).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("A missed Veteran watch brings Elara back to negotiate", async ({
  page,
}) => {
  const errors = errorsOn(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const w = newCampaign(0, "grand", true, "Ember");
  w.day = 2;
  const p = w.sides[0];
  p.save.gold = 900;
  for (let n = 0; n < 3; n++) shareVictory(p, p.save.team);
  decideOak(w, "writ");
  await resume(page, w);
  await expect(page.locator(".lampRisk")).toContainText("Check your reserves");
  await page.getByText("Grant safe passage").click();
  decideOak(w, "march");
  endDay(w);
  await resume(page, w);
  await page.locator(".oakNotice").click();
  await expect(page.locator(".lampRisk")).toContainText(
    "without Rowan and Elara",
  );
  await page.getByText("Take the lantern road").click();
  decideOak(w, "lantern");
  w.day = 9;
  await resume(page, w);
  await page.locator(".endTurn").click();
  await expect(page.locator(".oakCopy h1")).toHaveText("An empty loft", {
    timeout: 15000,
  });
  await expect(page.getByText("Grant safe passage")).toHaveCount(0);
  await expect(page.locator(".oakName")).toContainText("Elara");
  await page.getByText(/Pay reparations/).click();
  await expect(page.locator(".oakCopy h1")).toHaveText("Terms at the gate");
  await page.getByText("Return to map").click();
  await expect(page.locator(".oakNotice")).toContainText("Terms at the gate");
  expect(errors).toEqual([]);
});
