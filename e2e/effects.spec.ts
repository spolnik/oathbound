import { test, expect } from "@playwright/test";

test("Gallery plays both voice takes with the rig motion", async ({
  page,
}, info) => {
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Gallery").click();
  await page.getByRole("button", { name: /^Mythical/ }).click();
  await button("3D model").click();
  await button("Skills").click();
  const canvas = page.locator(".showcase canvas");
  for (const take of [0, 1]) {
    const loaded = page.waitForResponse((r) =>
      r.url().endsWith("/voices/17-" + take + ".mp3"),
    );
    await button("Battle cry").click();
    expect((await loaded).ok()).toBe(true);
    await expect(canvas).toHaveAttribute("data-performing", "true");
    await page.screenshot({ path: info.outputPath("cry.png") });
  }
  await expect(canvas).not.toHaveAttribute("data-performing", "true");
});

test("voice clips are exclusive to 1x and changing speed stops the speaker", async ({
  page,
}) => {
  test.setTimeout(65000);
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/voices/")) requests.push(r.url());
  });
  await page.addInitScript(() => {
    localStorage.setItem("oathbound.battleSpeed", "2");
    const decoded = new WeakSet<AudioBuffer>();
    const decode = AudioContext.prototype.decodeAudioData;
    AudioContext.prototype.decodeAudioData = async function (data) {
      const result = await decode.call(this, data);
      if (result.numberOfChannels === 1) decoded.add(result);
      return result;
    };
    const start = AudioBufferSourceNode.prototype.start;
    const stop = AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer && decoded.has(this.buffer))
        document.body.dataset.voice = "playing";
      start.apply(this, args);
    };
    AudioBufferSourceNode.prototype.stop = function (...args) {
      if (this.buffer && decoded.has(this.buffer))
        document.body.dataset.voice = "stopped";
      stop.apply(this, args);
    };
  });
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).click();
  await page.getByRole("button", { name: "Dungeons", exact: true }).click();
  await page.getByRole("button", { name: "Dragon’s Lair" }).click();
  await page.getByRole("button", { name: /^Begin battle/ }).click();
  const speed = page.getByTitle("Battle speed");
  await expect(speed).toHaveText("2×");
  await expect(page.locator(".arena .effects .burn").first()).toBeVisible({
    timeout: 48000,
  });
  expect(requests).toEqual([]);
  await speed.click();
  await expect(speed).toHaveText("4×");
  await page.waitForTimeout(1200);
  expect(requests).toEqual([]);
  await speed.click();
  await expect(page.locator("body")).toHaveAttribute("data-voice", "playing", {
    timeout: 15000,
  });
  await speed.click();
  await expect(page.locator("body")).toHaveAttribute("data-voice", "stopped");
  const count = requests.length;
  await page.waitForTimeout(1800);
  expect(requests).toHaveLength(count);
});

for (const width of [1366, 390])
  test(
    "Ashwing flies over the group, lands and keeps his debuffs at " + width,
    async ({ page }, info) => {
      test.setTimeout(80000);
      await page.setViewportSize({ width, height: width === 390 ? 844 : 768 });
      await page.addInitScript(() =>
        localStorage.setItem("oathbound.battleSpeed", "2"),
      );
      await page.goto("/");
      await page.getByRole("button", { name: "New game" }).click();
      await page.getByRole("button", { name: "Dungeons", exact: true }).click();
      await page.getByRole("button", { name: "Dragon’s Lair" }).click();
      await page.getByRole("button", { name: /^Begin battle/ }).click();
      const arena = page.locator(".arena");
      const field = arena.locator("canvas");
      await expect(arena.locator(".unitHud.dragon .hpTicks i")).toHaveCount(5);
      await expect(field).toHaveAttribute("data-wave", "3", { timeout: 40000 });
      await expect(arena.locator(".enemy .hpTicks i")).toHaveCount(5);
      await expect(
        arena.locator(".unitHud.ally").first().locator(".hpTicks i"),
      ).toHaveCount(2);
      if (width === 390) await arena.getByLabel("Switch camera angle").click();
      await expect(field).toHaveAttribute("data-flight", "true", {
        timeout: 30000,
      });
      await expect(arena.locator(".log h2")).toContainText("Scorching gale");
      await page.waitForTimeout(725);
      await page.screenshot({ path: info.outputPath("fly.png") });
      await expect(field).not.toHaveAttribute("data-flight", "true");
      await arena.getByRole("button", { name: "Battle effects" }).click();
      const panel = arena.getByRole("dialog");
      await expect(panel).toContainText("ACC");
      await expect(panel).toContainText("RES");
      await expect(panel).toContainText("Burn");
      await page.screenshot({ path: info.outputPath("effects.png") });
      await panel.getByLabel("Close effects").click();
      await expect(panel).not.toBeVisible();
    },
  );

test("manual play can bless a healthy party from the battlefield", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).click();
  await page.getByRole("switch", { name: "Auto battle" }).click();
  await page.getByRole("button", { name: /^Begin battle/ }).click();
  await page
    .getByRole("button", { name: /^Hawkeye/ })
    .click({ timeout: 15000 });
  const allies = page.locator(".unitHud.ally");
  await expect(page.locator(".unitHud.marked")).toHaveCount(4);
  const box = await allies.first().boundingBox();
  await page.mouse.click(box!.x + box!.width / 2, box!.y + 6);
  await expect(allies.locator(".focus")).toHaveCount(4);
  await expect(page.locator(".orderHeader h2")).toHaveText("Aldric");
  await page.getByRole("button", { name: "Battle effects" }).click();
  const panel = page.getByRole("dialog");
  await expect(panel).toContainText("Accuracy up");
  await expect(panel).toContainText("656 / 656 HP");
  await page.keyboard.press("Escape");
  await page.screenshot({ path: info.outputPath("blessing.png") });
});

test("Gallery skill icons switch from artwork to a chosen performance", async ({
  page,
}, info) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Gallery", exact: true }).click();
  await page.getByRole("button", { name: /^Mythical/ }).click();
  await page.getByRole("button", { name: "Skills", exact: true }).click();
  const canvas = page.locator(".showcase canvas");
  for (const name of [
    "Phoenix volley",
    "Heart of the forge",
    "Sunfire brand",
  ]) {
    await page.getByRole("button", { name: "Preview " + name }).click();
    await expect(canvas).toHaveAttribute("data-skill", name);
    await expect(canvas).toHaveAttribute("data-performing", "true");
    await page.waitForTimeout(760);
    await page.screenshot({ path: info.outputPath(name + ".png") });
  }
});

test("Gallery filters each faction safely and carries the chosen stance between models", async ({
  page,
}, info) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Gallery", exact: true }).click();
  const faction = page.getByLabel("Filter by faction");
  const cards = page.locator(".archive .card");
  await faction.selectOption({ label: "Humans" });
  await expect(cards).toHaveCount(13);
  await page.getByRole("button", { name: /^Mythical/ }).click();
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText("Flamus");
  await page.getByText("3D model", { exact: true }).click();
  const stance = page.getByRole("button", { name: "Battle stance" });
  await stance.click();
  const model = page.locator(".showcase canvas");
  await expect(model).toHaveAttribute("data-stance", "true");
  await faction.selectOption({ label: "Monsters" });
  await expect(
    page.getByRole("button", { name: /^All knights/ }),
  ).toBeDisabled();
  await page.locator("#gallery-15").click();
  await expect(model).toHaveAttribute("data-model", "blender");
  await expect(stance).toHaveAttribute("aria-pressed", "true");
  await page.screenshot({ path: info.outputPath("dread-stance.png") });
  await page.setViewportSize({ width: 390, height: 844 });
  await faction.selectOption({ label: "Elves" });
  await expect(cards).toHaveCount(10);
  await expect(stance).toBeVisible();
  await stance.click();
  await expect(model).toHaveAttribute("data-stance", "false");
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
});
