import { test, expect } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { emptyBook, startWorld } from "../src/kingdom/world";
for (const width of [1366, 390])
  test("Ride through Ironhold in 3D at " + width, async ({ page }) => {
    test.setTimeout(80000);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 818 });
    const errors: string[] = [];
    page.on("pageerror", (err) => {
      errors.push(err.message);
      console.log(String(err));
    });
    page.on("console", (m) => {
      if (m.type() === "error") {
        errors.push(m.text());
        console.log(m.text().slice(0, 840));
      }
    });
    const click = (name: string | RegExp) =>
      page
        .getByRole("button", { name, exact: typeof name === "string" })
        .first()
        .click({ timeout: 8000 });
    const shot = async (name: string) => {
      await page.waitForTimeout(1000);
      await page.screenshot({
        path: ".cache/valley" + name + width + ".jpg",
        quality: 94,
      });
    };
    const mode = width === 1366 ? "Cinematic" : "Balanced";
    await page.addInitScript(
      (mode) => localStorage.setItem("oathbound.graphics", mode),
      mode,
    );
    await page.goto("/");
    await click("Kingdoms");
    await page.locator(".paintedRealms button").first().click();
    await page.getByLabel("Campaign size").selectOption("classic");
    await click("Begin campaign");
    await click("Skip story");
    await click("Explore in 3D");
    const canvas = page.locator(".valleyWindow canvas");
    await expect(canvas).toHaveAttribute("data-valley", "ready", {
      timeout: 16000,
    });
    await expect(canvas).toHaveAttribute("data-city", "ironhold", {
      timeout: 10000,
    });
    await expect(canvas).toHaveAttribute("data-graphics", mode);
    await expect(canvas).toHaveAttribute(
      "data-shadows",
      mode === "Cinematic" ? "3072" : "1536",
    );
    await shot("Start");
    const sawmill = page.locator('.valleyPin[data-kind="W"]:visible').first();
    await expect(sawmill).toBeVisible();
    const pin = (await sawmill.boundingBox())!;
    for (const selector of [".almanac", ".rideMeter", ".surveyTools"]) {
      const control = (await page
        .locator(".valleyMap " + selector)
        .boundingBox())!;
      expect(
        pin.x + pin.width <= control.x ||
          control.x + control.width <= pin.x ||
          pin.y + pin.height <= control.y ||
          control.y + control.height <= pin.y,
        selector,
      ).toBe(true);
    }
    await sawmill.click({ trial: true });
    const names = page.getByRole("button", { name: "Map labels", exact: true });
    const home = page
      .locator('.valleyPin[data-kind="C"][data-owner="0"]')
      .first();
    await expect(home).toBeVisible();
    await names.click();
    await expect(names).toHaveAttribute("aria-pressed", "false");
    await expect(home).toBeHidden();
    await expect(page.locator(".valleyChest:visible")).toHaveCount(0);
    await shot("Scenery");
    await names.click();
    await expect(home).toBeVisible();
    await click("Find home castle");
    await shot("City");
    await click("Turn right");
    await shot("Turn");
    await click("Enter castle");
    await expect(page.locator(".keepVista")).toBeVisible();
    await click("Map");
    await expect(canvas).toHaveAttribute("data-valley", "ready", {
      timeout: 16000,
    });
    if (width === 390) {
      await click("Zoom out");
      await click("Zoom out");
      await page.waitForTimeout(800);
      const rect = (await canvas.boundingBox())!;
      await page.mouse.move(
        rect.x + rect.width * 0.71,
        rect.y + rect.height * 0.63,
      );
      await page.mouse.down();
      await page.mouse.move(
        rect.x + rect.width * 0.34,
        rect.y + rect.height * 0.63,
        { steps: 8 },
      );
      await page.mouse.up();
      await page.waitForTimeout(600);
    }
    const gold = page.locator('[data-valley-pin="19"]');
    await gold.click({ timeout: 6000 });
    await shot("Gold");
    // A turn rebuilds the scene on this canvas. Only leaving 3D should
    // release its context, even when the map gained an estate.
    const surface = await canvas.evaluateHandle((node: HTMLCanvasElement) => {
      const gl = node.getContext("webgl2")!;
      return { node, gl, canRelease: !!gl.getExtension("WEBGL_lose_context") };
    });
    await click("Confirm");
    await expect(page.locator(".valleyMap .rideMeter")).not.toContainText(
      "250 / 250",
    );
    await shot("Mine");
    await expect(gold).toHaveAttribute("data-owner", "0");
    await expect(page.locator(".valleyMap .rideMeter")).toContainText(
      "146 / 250",
    );
    await click("End turn");
    await expect(page.locator(".warTime")).toContainText("Day 2", {
      timeout: 12000,
    });
    await expect(canvas).toHaveAttribute("data-valley", "ready");
    expect(
      await surface.evaluate(
        ({ node, gl }) => node.isConnected && !gl.isContextLost(),
      ),
    ).toBe(true);
    await click("Painted map");
    await expect
      .poll(() =>
        surface.evaluate(
          ({ node, gl, canRelease }) =>
            !node.isConnected && (!canRelease || gl.isContextLost()),
        ),
      )
      .toBe(true);
    await surface.dispose();
    await expect(
      page.locator(".atlasStage canvas[data-terrain=ready]"),
    ).toBeVisible({ timeout: 12000 });
    expect(errors).toEqual([]);
  });

test("Visit all six 3D capitals in Classic on Performance with reduced motion", async ({
  browser,
}) => {
  test.setTimeout(150000);
  for (const [chapter, city] of [
    "ironhold",
    "briarwatch",
    "frosthaven",
    "starfall",
    "copperhall",
    "emberfen",
  ].entries()) {
    const page = await browser.newPage({
      viewport: { width: 1180, height: 750 },
      reducedMotion: "reduce",
    });
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.addInitScript(() =>
      localStorage.setItem("oathbound.graphics", "Performance"),
    );
    const click = (name: string) =>
      page
        .getByRole("button", { name, exact: true })
        .first()
        .click({ timeout: 9500 });
    await page.goto("/");
    await click("Kingdoms");
    await page.locator(".paintedRealms button").nth(chapter).click();
    await page.getByLabel("Campaign size").selectOption("classic");
    await click("Begin campaign");
    await click("Skip story");
    await click("Explore in 3D");
    const canvas = page.locator(".valleyWindow canvas");
    await expect(canvas).toHaveAttribute("data-city", city, { timeout: 16000 });
    await click("Find home castle");
    await page.waitForTimeout(500);
    await expect(canvas).toHaveAttribute("data-shadows", "0");
    await page.screenshot({ path: ".cache/valley-" + city + ".jpg" });
    await click("Painted map");
    await expect(page.locator(".country[data-terrain=ready]")).toBeVisible({
      timeout: 11000,
    });
    expect(errors).toEqual([]);
    await page.close();
  }
});

test("Paused valley sleeps, redraws for zoom and resumes live animation", async ({
  page,
}) => {
  test.setTimeout(45000);
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const draw = gl.drawElements;
    gl.drawElements = function (...args) {
      const canvas = this.canvas;
      if (
        canvas instanceof HTMLCanvasElement &&
        canvas.closest(".valleyWindow")
      ) {
        const counter = window as Window & { draws?: number };
        counter.draws = (counter.draws ?? 0) + 1;
      }
      return draw.apply(this, args);
    };
  });
  await page.goto("/#wonders");
  await page.getByRole("button", { name: "Challenge the court" }).click();
  const map = page.locator(".valleyWindow canvas[data-valley=ready]");
  await map.waitFor();
  const count = () =>
    page.evaluate(() => (window as Window & { draws?: number }).draws ?? 0);
  await expect.poll(count).toBeGreaterThan(0);
  async function settled() {
    await page.waitForTimeout(1800);
    const still = await count();
    await page.waitForTimeout(300);
    expect(await count()).toBe(still);
    return still;
  }
  const prepare = page.getByRole("button", { name: /Prepare company/ });
  await prepare.click();
  const behind = await settled();
  await page.keyboard.press("Escape");
  await expect.poll(count).toBeGreaterThan(behind);
  await page.getByTitle("Pause map effects").click();
  const paused = await settled();
  await prepare.click();
  await page.keyboard.press("Escape");
  expect(await settled()).toBe(paused);
  await map.press("+");
  await expect.poll(count).toBeGreaterThan(paused);
  const zoomed = await settled();
  await page.getByTitle("Play map effects").click();
  await expect.poll(count).toBeGreaterThan(zoomed);
});

// Hold an essential atlas sheet indefinitely. The 3D world has its own
// terrain and can start before the painted map is ready.
for (const width of [1366, 390])
  test(
    "Enter 3D while the painted map is still loading at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      let release!: () => void;
      const held = new Promise<void>((resolve) => (release = resolve));
      await page.route("**/atlas/wilds.webp", async (route) => {
        await held;
        await route.continue();
      });
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true }).first();
      try {
        await page.goto("/");
        await button("Kingdoms").click();
        await page.locator(".paintedRealms button").first().click();
        await page.getByLabel("Campaign size").selectOption("classic");
        await button("Begin campaign").click();
        await button("Skip story").click();
        const curtain = page.locator(".sceneLoading.survey");
        await expect(curtain).toBeVisible();
        await expect(page.locator(".surveyTools button:visible")).toHaveCount(
          1,
        );
        await button("Explore in 3D").click({ timeout: 3000 });
        await expect(page.locator(".valleyWindow canvas")).toHaveAttribute(
          "data-valley",
          "ready",
          { timeout: 16000 },
        );
        await button("Painted map").click();
        await expect(curtain).toBeVisible();
        release();
        await expect(curtain).toHaveCount(0, { timeout: 16000 });
        await expect(button("Center company")).toBeVisible();
        await expect(page.locator(".valleyWindow")).toHaveCount(0);
        expect(errors).toEqual([]);
      } finally {
        release();
      }
    },
  );

for (const width of [390, 1366])
  test(
    "Gate road counts a broken dragon bond after reload at " + width,
    async ({ page }) => {
      test.setTimeout(50000);
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      const book = emptyBook(),
        w = startWorld(5, false, false, undefined, "", 2, true);
      book.last = 5;
      book.games[5] = w;
      w.seenScenes = [0, 1, 2];
      w.cinder!.bonds[0].fate = "Freed";
      // A cleared lair is not itself a broken dragon bond.
      w.sides[0].seals = w.map.flatMap((m, i) => (m.kind === "D" ? [i] : []));
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await seedWorld(page, book);
      await page.reload();
      const click = (name: string) =>
        page
          .getByRole("button", { name, exact: true })
          .first()
          .click({ timeout: 8000 });
      await click("Kingdoms");
      await click("Resume · Day 1");
      await click("Explore in 3D");
      await expect(page.locator("canvas[data-valley=ready]")).toBeVisible({
        timeout: 14000,
      });
      const bar = page.locator(".valleyMap .mapStatus");
      await expect(bar).toContainText("Dragon bonds broken · 1/2 stones lit");
      await expect(
        bar.getByRole("button", { name: "Build here" }),
      ).toBeInViewport();
      await click("Find home castle");
      await expect(bar).toContainText("1/2 stones lit");
      await page.screenshot({ path: ".cache/road-seals-" + width + ".jpg" });
      await click("Enter castle");
      await expect(page.locator(".keepVista")).toBeVisible();
      expect(errors).toEqual([]);
    },
  );
