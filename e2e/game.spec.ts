import { names, isHero } from "../src/game";
import { playOut } from "./battle";
import { test, expect, type Page } from "@playwright/test";
test.setTimeout(90000);
// These tests transfer gear across weapon classes. Fix the reward roll after combat starts.
async function rollArmor(page: Page) {
  await page.evaluate(() => {
    Math.random = () => 0.35;
  });
}
for (const [width, height] of [
  [1440, 900],
  [390, 844],
]) {
  test(
    "battle, equip, summon and reload at " + width,
    async ({ page }, info) => {
      await page.setViewportSize({ width, height });
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto("/");
      await page.getByRole("button", { name: "New game" }).click();
      const click = (name: RegExp) =>
        page.getByRole("button", { name }).click();
      await expect(page.getByText("Outrider Camp")).toBeVisible();
      await page.screenshot({
        path: info.outputPath("campaign.png"),
        fullPage: true,
      });
      await click(/Stage 1.2/);
      await expect(
        page.getByRole("button", { name: /Clear 1/ }),
      ).toBeDisabled();
      await click(/Stage 1.1/);
      await click(/Begin battle/i);
      await click(/Pause/);
      await playOut(page);
      await click(/Next stage/);
      await click(/^Dungeons$/);
      await click(/Dragon’s Lair/);
      await click(/Begin battle/);
      await rollArmor(page);
      await playOut(page);
      await click(/View in Knights/);
      await click(/Enhance/);
      await click(/^Equip · Aldric/);
      await page.reload();
      await page.getByRole("button", { name: "Continue" }).click();
      await expect(page.getByText("Watch Hill")).toBeVisible();
      await click(/^Knights$/);
      await click(/^Gear$/);
      await expect(page.getByText("Unequip · Aldric")).toBeVisible();
      await click(/^Summon$/);
      await expect(page.getByText(/Legendary in 80/)).toBeVisible();
      await expect(page.getByText("Free preview")).toBeVisible({
        timeout: 15000,
      });
      await page.screenshot({
        path: info.outputPath("summon.png"),
        fullPage: true,
      });
      await click(/Summon ×10/);
      await click(/Skip/);
      await expect(page.locator(".reveal")).toHaveCount(10);
      await click(/^Knights$/);
      await page.locator(".rosterKnight").last().click();
      await click(/Add to party/);
      await click(/Replace Aldric/);
      await page.reload();
      await page.getByRole("button", { name: "Continue" }).click();
      await expect(page.getByTitle("Aldric")).toHaveCount(0);
      await expect(page.getByRole("alert")).toHaveCount(0);
      expect(errors).toEqual([]);
    },
  );
}

test("backup round trip", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).click();
  const settings = page.getByRole("button", { name: "Settings" });
  await settings.click();
  const downloaded = page.waitForEvent("download");
  await page.getByText("Export save").click();
  const file = await (await downloaded).path();
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: /Begin battle/i }).click();
  await playOut(page);
  await page.getByText("Next stage").click();
  await settings.click();
  await page.getByLabel("Import a backup").setInputFiles(file);
  await page.getByText("Replace current save").click();
  await page.reload();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Outrider Camp")).toBeVisible();
  await expect(page.getByText("0 / 5 stages cleared")).toBeVisible();
});

for (const [width, height] of [
  [390, 844],
  [1366, 768],
]) {
  test("party picker and damage at " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.getByRole("button", { name: "New game" }).click();
    const click = (name: RegExp) => page.getByRole("button", { name }).click();
    await expect(page.locator(".dossier .roleBadge")).toHaveCount(8);
    await click(/Change Rowan/);
    await expect(
      page.getByRole("button", { name: "Select Rowan" }),
    ).toHaveAttribute("aria-pressed", "true");
    const art = page.locator(".bannerArt");
    const positions = await art.evaluateAll((elements) =>
      elements.map((el) => getComputedStyle(el).backgroundPositionX),
    );
    expect(new Set(positions).size).toBe(4);
    await click(/Finn/);
    await expect(
      page.getByRole("button", { name: "Select Finn" }),
    ).toHaveAttribute("aria-pressed", "true");
    await click(/Undo/);
    await expect(
      page.getByRole("button", { name: "Select Rowan" }),
    ).toHaveAttribute("aria-pressed", "true");
    await click(/Finn/);
    await page.getByText("Cancel", { exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Change Rowan" }),
    ).toBeVisible();
    await click(/Choose party/);
    await click(/Select Rowan/);
    await page.screenshot({
      path: info.outputPath("party.png"),
      animations: "disabled",
    });
    await click(/Finn/);
    await click(/Save party/);
    await page.reload();
    await page.getByRole("button", { name: "Continue" }).click();
    await click(/Begin battle/i);
    await expect(
      page.locator(".liveDamage").filter({ hasText: /[1-9]/ }).first(),
    ).toBeVisible();
    await click(/Pause/);
    await expect(page.locator(".fighter .roleBadge")).toHaveCount(8);
    await page.screenshot({ path: info.outputPath("live.png") });
    await playOut(page);
    await expect(page.locator(".allies .sideTotal b")).toHaveText("1,020");
    await expect(page.locator(".score")).toHaveCount(8);
    await expect(page.locator(".allies")).toContainText("Finn");
    await expect(page.locator(".opposition")).toContainText("Raider 2");
    await page.screenshot({
      path: info.outputPath("report.png"),
      animations: "disabled",
    });
    const incoming = await page.locator(".opposition .sideTotal b").innerText();
    await click(/Damage taken/);
    await expect(page.locator(".allies .sideTotal b")).toHaveText(incoming);
    await click(/Healing/);
    await expect(page.locator(".opposition .sideTotal b")).toHaveText("0");
    await click(/Fight again/);
    await expect(page.locator(".liveDamage")).toHaveCount(8);
    await expect(page.locator(".liveDamage").first()).toHaveText("0 DMG");
  });
}

for (const width of [390, 1366]) {
  test("loadout and gallery at " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 768 });
    await page.goto("/");
    await page.getByRole("button", { name: "New game" }).click();
    const click = (name: RegExp) => page.getByRole("button", { name }).click();
    await click(/^Knights$/);
    await expect(page.locator(".rosterKnight")).toHaveCount(6);
    await expect(page.locator(".slot")).toHaveCount(10);
    await click(/^Rowan Ranger/);
    await click(/^Boots · Empty/);
    await expect(page.getByLabel("Filter slot")).toHaveValue("5");
    await expect(page.getByRole("heading", { name: "Rowan" })).toBeVisible();
    await click(/^Gallery$/);
    await expect(page.locator(".archive .card")).toHaveCount(43);
    await click(/^Legendary/);
    await expect(page.locator(".archive .card")).toHaveCount(8);
    await click(/^Seraph Legendary/);
    await expect(page.locator(".story")).toContainText("winged helm");
    await click(/^Rare /);
    await click(/^Elara Rare/);
    await click(/^View in Knights/);
    await expect(page.getByRole("heading", { name: "Elara" })).toBeVisible();
    await click(/^Dungeons$/);
    await click(/Dragon’s Lair/);
    await click(/Begin battle/i);
    await rollArmor(page);
    await playOut(page);
    await click(/View in Knights/);
    await click(/^Equip · Elara/);
    await expect(page.locator(".slot .gearTile:not(.vacant)")).toHaveCount(1);
    await page.screenshot({
      path: info.outputPath("loadout.png"),
      animations: "disabled",
    });
    await click(/^Aldric Guardian/);
    await click(/^Transfer · Aldric/);
    await click(/^Elara Cleric/);
    await expect(page.locator(".slot .gearTile:not(.vacant)")).toHaveCount(0);
    await expect(page.locator(".rosterKnight").first()).toBeInViewport();
  });
}

test("interactive models and illustrations", async ({ page }, info) => {
  await page.setViewportSize({ width: 1320, height: 840 });
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).click();
  await page.getByText("Gallery", { exact: true }).click();
  await expect(page.locator(".fullKnight")).toBeVisible();
  await page.getByText("3D model").click();
  const canvas = page.locator(".artViewport canvas");
  await expect(canvas).toHaveAttribute("data-model", "blender");
  await canvas.screenshot({ path: info.outputPath("model.png") });
  await page.getByRole("button", { name: /Rowan Uncommon/ }).click();
  await expect(canvas).toHaveAccessibleName(/Rowan in 3D/);
  await page.getByRole("button", { name: "Portrait", exact: true }).click();
  await expect(canvas).toHaveAttribute("data-framing", "portrait");
  await page.getByRole("button", { name: "Rotate 360°" }).click();
  await expect(canvas).toHaveAttribute("data-rotating", "true");
  await canvas.press("ArrowRight");
  await expect(canvas).toHaveAttribute("data-rotating", "false");
  await canvas.screenshot({ path: info.outputPath("ranger.png") });
  await page.getByRole("button", { name: "Full length" }).click();
  await expect(canvas).toHaveAttribute("data-framing", "full");
  await page.getByText("Artwork").click();
  await page.screenshot({
    path: info.outputPath("art.png"),
    animations: "disabled",
  });
});

test("3D battle can pause, switch views, accelerate and resolve", async ({
  page,
}, info) => {
  test.setTimeout(80000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).click();
  await page.getByText("Begin battle").click();
  await expect(page.getByText("Preparing battlefield…")).toHaveCount(0, {
    timeout: 12000,
  });
  await expect(page.getByLabel("3D battlefield")).toBeVisible();
  await page.getByLabel("Pause").click();
  await expect(page.getByText("Skip")).toHaveCount(0);
  const action = page.getByRole("switch", { name: "Action camera" });
  await expect(action).not.toBeChecked();
  const bars = page.locator(".unitHud");
  await expect(bars).toHaveCount(8);
  const values = await page
    .locator(".lineup:not(.enemy) meter, .lineup.enemy meter")
    .evaluateAll((els) => els.map((el) => el.getAttribute("value")!));
  await expect(bars.locator(".hpStrip")).toHaveText(Array(8).fill(""));
  expect(
    await bars
      .locator(".hpStrip")
      .evaluateAll((els) => els.map((el) => el.title.split(" ")[0])),
  ).toEqual([...values.slice(4), ...values.slice(0, 4)]);
  await page.screenshot({ path: info.outputPath("overhead.png") });
  await page.getByLabel("Switch camera angle").click();
  await expect(page.getByLabel("3D battlefield")).toHaveAttribute(
    "data-camera",
    "diagonal",
  );
  await expect(action).not.toBeChecked();
  await action.click();
  await expect(action).toBeChecked();
  await page.screenshot({ path: info.outputPath("diagonal.png") });
  await page.getByLabel("Zoom in", { exact: true }).click();
  await expect(page.getByLabel("3D battlefield")).toHaveAttribute(
    "data-zoom",
    "1",
  );
  await page.getByLabel("Zoom out", { exact: true }).click();
  await page.getByText("Portraits").click();
  await expect(page.getByLabel("3D battlefield")).toHaveCount(0);
  await page.getByText("3D view").click();
  await page.getByText("1×", { exact: true }).click();
  await page.getByText("2×", { exact: true }).click();
  await page.getByLabel("Play", { exact: true }).click();
  await expect(page.locator(".fighter.fallen").first()).toBeVisible({
    timeout: 50000,
  });
  await expect(page.locator(".unitHud[hidden]").first()).toBeAttached();
  await page.screenshot({ path: info.outputPath("fallen.png") });
  await expect(page.getByText("Victory")).toBeVisible({ timeout: 70000 });
  await expect(page.locator(".allies .sideTotal b")).toHaveText("1,020");
  await page.reload();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByText("Begin battle").click();
  await expect(page.getByTitle("Battle speed")).toHaveText("4×");
  await expect(action).toBeChecked();
  await action.click();
  await expect(action).not.toBeChecked();
  expect(errors).toEqual([]);
});
test("all knight models load in the gallery", async ({ page }, info) => {
  test.setTimeout(180000);
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).click();
  await page.getByText("Gallery", { exact: true }).click();
  await page.getByText("3D model").click();
  for (const btn of await page.locator(".archive .card").all()) {
    await btn.click();
    const name = await btn.locator("b").innerText();
    await expect(
      page.getByLabel(name + " in 3D", { exact: false }),
    ).toHaveAttribute("data-model", "blender");
    await page
      .locator(".artViewport canvas")
      .screenshot({ path: info.outputPath(name + ".png") });
    if (name === "Seraph" || name === "Rowan") {
      await page.getByLabel("Compare artwork and 3D model").click();
      const dialog = page.getByRole("dialog");
      const model = dialog.locator("canvas");
      await expect(model).toHaveAttribute("data-model", "blender");
      await dialog.screenshot({ path: info.outputPath(name + "-compare.png") });
      await model.dblclick();
      await model.press("ArrowRight");
      await model.screenshot({ path: info.outputPath(name + "-detail.png") });
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
    }
  }
});

test("summoning ceremony, replay and reload charge only for draws", async ({
  page,
}, info) => {
  test.setTimeout(80000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).click();
  await page.getByText("Summon", { exact: true }).click();
  const balance = page.locator("header").getByTitle("Gems");
  await expect(page.getByText("Free preview")).toBeVisible({ timeout: 15000 });
  await expect(page.getByLabel("Seraph’s winged helm")).toBeVisible();
  await page.getByText("Free preview").click();
  await expect(page.locator(".arrivalNames h2")).toHaveText("Seraph", {
    timeout: 15000,
  });
  await page.getByText("Skip").click();
  await expect(balance).toHaveText("1,200");
  await page.getByRole("button", { name: /Summon ×1 100/ }).click();
  await expect(page.locator(".arrivalNames h2")).toBeVisible({
    timeout: 15000,
  });
  const summoned = await page.locator(".arrivalNames h2").innerText();
  await expect(page.locator(".reveal b")).toHaveText(summoned, {
    timeout: 15000,
  });
  await expect(balance).toHaveText("1,100");
  await page.getByRole("button", { name: "Replay", exact: true }).click();
  await page.getByText("Skip").click();
  await expect(balance).toHaveText("1,100");
  await page.getByRole("button", { name: /Summon ×10/ }).click();
  await expect(page.locator(".arrivalNames h2").first()).toBeVisible({
    timeout: 15000,
  });
  await page.screenshot({ path: info.outputPath("landing.png") });
  await expect(page.locator(".reveal")).toHaveCount(10, { timeout: 35000 });
  await expect(balance).toHaveText("100");
  await page.getByRole("button", { name: /Summon ×1 100/ }).click();
  await page.reload();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(balance).toHaveText("0");
  expect(errors).toEqual([]);
});
test("reduced motion goes straight to the results", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).click();
  await page.getByText("Summon", { exact: true }).click();
  await page.getByRole("button", { name: /Summon ×10/ }).click();
  await expect(page.locator(".reveal")).toHaveCount(10);
  await expect(page.locator("header").getByTitle("Gems")).toHaveText("200");
});
test("portrait combat and immediate summons work without WebGL", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (type, ...args) {
        return type === "webgl2"
          ? null
          : Reflect.apply(original, this, [type, ...args]);
      },
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).click();
  await page.getByText("Begin battle").click();
  await expect(page.getByText("3D unavailable")).toBeVisible({
    timeout: 15000,
  });
  await playOut(page);
  await page.getByText("Next stage").click();
  await page.getByText("Summon", { exact: true }).click();
  await expect(page.getByText(/Summons reveal instantly/)).toBeVisible({
    timeout: 15000,
  });
  await page.getByRole("button", { name: /Summon ×10/ }).click();
  await expect(page.locator(".reveal")).toHaveCount(10);
});

test("campaign enemies have artwork and animated models", async ({
  page,
}, info) => {
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).click();
  await page.getByText("Gallery", { exact: true }).click();
  await page.getByRole("button", { name: /Enemies/ }).click();
  await expect(page.locator(".archive .card")).toHaveCount(25);
  await expect(page.locator(".fullKnight")).toBeVisible();
  await page.getByText("3D model").click();
  for (const name of names.filter((_, id) => !isHero(id))) {
    await page.locator(".archive .card").filter({ hasText: name }).click();
    const model = page.getByLabel(name + " in 3D", { exact: false });
    await expect(model).toHaveAttribute("data-model", "blender");
    await expect(page.getByText(/First encounter/)).toBeVisible();
    await expect(page.getByText("Available through summons.")).toHaveCount(0);
    await model.screenshot({ path: info.outputPath(name + ".png") });
  }
  await page.getByRole("button", { name: /All knights/ }).click();
  await expect(page.locator(".archive .card")).toHaveCount(43);
});

test("portrait comparison tracks the selected knight", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1400, height: 940 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).click();
  await page.getByText("Gallery", { exact: true }).click();
  await page.getByText("3D model").click();
  for (const name of [
    "Rowan",
    "Elara",
    "Imani",
    "Isolde",
    "Finn",
    "Gareth",
    "Osric",
    "Darius",
    "Edric",
    "Seraph",
  ]) {
    await page.locator(".archive .card").filter({ hasText: name }).click();
    await page.getByLabel("Compare artwork and 3D model").click();
    const dlg = page.getByRole("dialog");
    const model = dlg.locator("canvas");
    await expect(model).toHaveAttribute("data-model", "blender");
    if (name === "Rowan")
      await dlg.getByText("Portrait", { exact: true }).click();
    await expect(model).toHaveAttribute("data-framing", "portrait");
    await dlg.screenshot({ path: info.outputPath(name + ".png") });
    if (name !== "Seraph" && name !== "Osric") {
      const steps = ["Darius", "Isolde", "Imani", "Edric"].includes(name)
        ? 4
        : 3;
      for (let i = 0; i < steps; i++) await model.press("ArrowLeft");
      await model.screenshot({ path: info.outputPath(name + "-right.png") });
      for (let i = 0; i < 3; i++) await model.press("ArrowLeft");
      await model.screenshot({ path: info.outputPath(name + "-ear.png") });
      for (let i = 0; i < steps + 6; i++) await model.press("ArrowRight");
      await model.screenshot({ path: info.outputPath(name + "-left.png") });
      for (let i = 0; i < 3; i++) await model.press("ArrowRight");
      await model.screenshot({ path: info.outputPath(name + "-side.png") });
      for (let i = 0; i < 6; i++) await model.press("ArrowRight");
      await model.screenshot({ path: info.outputPath(name + "-back.png") });
    }
    await dlg.getByLabel("Close comparison").click();
  }
});

test("inspect Ashwing without creating a save", async ({ page }, info) => {
  await page.goto("/");
  const button = (name: string | RegExp) => page.getByRole("button", { name });
  await button("Gallery").click();
  await button(/Enemies/).click();
  await button(/Ashwing Boss/).click();
  await page.evaluate(async () => {
    const img = new Image();
    img.src = "/ashwing-gallery.png";
    await img.decode();
  });
  await page.screenshot({
    path: info.outputPath("gallery.png"),
    animations: "disabled",
  });
  await button("Enlarge artwork").click();
  const image = page.getByRole("dialog").locator("img");
  await expect(image).toBeVisible();
  await expect(image).toHaveAttribute("src", "/ashwing-gallery.png");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(image).toBeInViewport({ ratio: 0.99 });
  await page.keyboard.press("Escape");
  await button("Main menu").click();
  await expect(button("Continue")).toHaveCount(0);
  await expect(button("New game")).toBeVisible();
});

test("boss portraits and profiles", async ({ page }, info) => {
  await page.setViewportSize({ width: 1500, height: 1024 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByText("Gallery", { exact: true }).click();
  await page.getByRole("button", { name: /Enemies/ }).click();
  await page.getByText("3D model").click();
  for (const name of ["Dread King", "Ashwing"]) {
    await page.locator(".archive .card").filter({ hasText: name }).click();
    await page.getByLabel("Compare artwork and 3D model").click();
    const dlg = page.getByRole("dialog"),
      canvas = dlg.locator("canvas");
    await expect(canvas).toHaveAttribute("data-model", "blender");
    await dlg.screenshot({ path: info.outputPath(name + ".png") });
    await dlg.getByText("Portrait", { exact: true }).click();
    await dlg.screenshot({ path: info.outputPath(name + "-face.png") });
    await dlg.getByText("Full length", { exact: true }).click();
    if (name === "Ashwing") {
      await page.setViewportSize({ width: 390, height: 844 });
      await expect(canvas).toBeInViewport({ ratio: 0.99 });
      await dlg.screenshot({ path: info.outputPath("ashwing-mobile.png") });
      await page.setViewportSize({ width: 1500, height: 1024 });
    }
    for (const suffix of ["-side", "-back"]) {
      for (let i = 0; i < 6; i++) await canvas.press("ArrowRight");
      await canvas.screenshot({
        path: info.outputPath(name + suffix + ".png"),
      });
    }
    await dlg.getByLabel("Close comparison").click();
  }
});

test.describe("Portrait camera", () => {
  test.use({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  test("tilting a portrait leaves the plinth level and reset restores both frames", async ({
    page,
  }, info) => {
    await page.goto("/");
    const button = (name: string | RegExp) =>
      page.getByRole("button", { name, exact: typeof name === "string" });
    await button("Gallery").tap();
    await button(/Elara/).tap();
    await button("3D model").tap();
    const canvas = page.locator(".artViewport canvas");
    await expect(canvas).toHaveAttribute("data-model", "blender");
    // Crop the browser's keyboard focus ring and keep the figure.
    await canvas.scrollIntoViewIfNeeded();
    const rect = (await canvas.boundingBox())!;
    const clip = {
      x: rect.x + 6,
      y: rect.y + 6,
      width: rect.width - 12,
      height: rect.height - 12,
    };
    const still = () => page.screenshot({ clip });
    const body = await still();
    await button("Portrait").tap();
    await expect(canvas).toHaveAttribute("data-framing", "portrait");
    const initial = await still();
    const touch = await page.context().newCDPSession(page);
    const point = {
      x: rect.x + rect.width / 2,
      y: rect.y + rect.height * 0.25,
    };
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [point],
    });
    // Ease to a stop before lifting the finger. A single 112px jump
    // produces a fling in Chromium that consumes the next tap.
    for (const dy of [10, 32, 63, 88, 103, 109, 111, 112]) {
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ ...point, y: point.y + dy }],
      });
      await page.evaluate(
        () => new Promise<void>((done) => requestAnimationFrame(() => done())),
      );
    }
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await touch.detach();
    await expect.poll(async () => (await still()).equals(initial)).toBe(false);
    const raised = await page.screenshot({
      clip,
      path: info.outputPath("raised.png"),
    });
    await button("Full length").tap();
    await expect(canvas).toHaveAttribute("data-framing", "full");
    await expect.poll(async () => (await still()).equals(body)).toBe(true);
    await button("Portrait").tap();
    await expect.poll(async () => (await still()).equals(raised)).toBe(true);
    await button("Reset view").tap();
    await expect.poll(async () => (await still()).equals(initial)).toBe(true);
    await canvas.press("ArrowDown");
    await expect.poll(async () => (await still()).equals(initial)).toBe(false);
    await canvas.press("Home");
    await expect.poll(async () => (await still()).equals(initial)).toBe(true);
  });
});
