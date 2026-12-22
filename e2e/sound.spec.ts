import { test, expect } from "@playwright/test";
import { synth } from "../src/battleAudio";
const landingFrames = synth("landing").length;

test("sound starts on interaction, pauses when hidden and remembers volume", async ({
  page,
}, info) => {
  // Observe the actual signal being sent to the speakers without recording
  // computer audio or relying on a particular output device.
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (
      this: AudioNode,
      ...args: unknown[]
    ) {
      if (args[0] === this.context.destination) {
        const meter = this.context.createAnalyser();
        Reflect.apply(connect, this, [meter]);
        Object.assign(window, { meter });
      }
      return Reflect.apply(connect, this, args);
    } as typeof connect;
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const signal = () =>
    page.evaluate(() => {
      const { meter } = window as Window & { meter?: AnalyserNode };
      if (!meter) return "silent";
      if (meter.context.state !== "running") return meter.context.state;
      const samples = new Float32Array(meter.fftSize);
      meter.getFloatTimeDomainData(samples);
      return samples.some((v) => Math.abs(v) > 0.001) ? "playing" : "silent";
    });
  await page.goto("/");
  await expect(button("Gallery")).toBeVisible();
  expect(await signal()).toBe("silent");
  await button("Gallery").click();
  await expect.poll(signal).toBe("playing");
  for (const hidden of [true, false]) {
    await page.evaluate((hidden) => {
      Object.defineProperty(document, "hidden", {
        value: hidden,
        configurable: true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
    await expect.poll(signal).toBe(hidden ? "suspended" : "playing");
  }
  await button("Mute music, nature and battle sounds").click();
  await expect.poll(signal).toBe("suspended");
  await page.reload();
  await button("New game").click();
  await button("Settings").click();
  expect(await signal()).toBe("silent");
  const slider = page.getByRole("slider", { name: "Game volume" });
  await expect(slider).toHaveValue("0");
  await slider.press("End");
  await expect.poll(signal).toBe("playing");
  await slider.press("ArrowLeft");
  await page.reload();
  await button("Continue").click();
  await button("Settings").click();
  await expect(slider).toHaveValue("99");
  await page.setViewportSize({ width: 390, height: 744 });
  await expect(slider).toBeInViewport();
  await page.screenshot({ path: info.outputPath("settings.png") });
});

test("battle mixes weapon and armor on impact and stops on pause", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    const shots: number[] = [];
    Object.assign(window, { shots });
    AudioBufferSourceNode.prototype.start = function (
      this: AudioBufferSourceNode,
      ...args: number[]
    ) {
      if (this.buffer?.numberOfChannels === 1 && !this.loop)
        shots.push(this.buffer.length);
      return Reflect.apply(start, this, args);
    };
  });
  const count = () =>
    page.evaluate(() => (window as Window & { shots: number[] }).shots.length);
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).click();
  await page.getByText("Begin battle").click();
  await expect.poll(count, { timeout: 16000 }).toBeGreaterThanOrEqual(3);
  await page.getByLabel("Pause", { exact: true }).click();
  const stopped = await count();
  await page.waitForTimeout(900);
  expect(await count()).toBe(stopped);
  await page.getByText("Portraits", { exact: true }).click();
  await page.getByTitle("Battle speed").click();
  await page.getByTitle("Battle speed").click();
  await page.getByLabel("Play", { exact: true }).click();
  await expect.poll(count).toBeGreaterThan(stopped + 2);
});

test("battle music starts and fades back to the menu after combat", async ({
  page,
}) => {
  test.setTimeout(50000);
  await page.addInitScript(() => {
    localStorage.setItem("oathbound.battleSpeed", "4");
    const create = AudioContext.prototype.createMediaElementSource;
    AudioContext.prototype.createMediaElementSource = function (element) {
      const node = create.call(this, element);
      const meter = this.createAnalyser();
      node.connect(meter);
      const tracks = ((
        window as Window & {
          tracks?: { element: HTMLMediaElement; meter: AnalyserNode }[];
        }
      ).tracks ??= []);
      tracks.push({ element, meter });
      return node;
    };
  });
  const playing = (path: string) =>
    page.evaluate((path) => {
      for (const { element, meter } of (
        window as Window & {
          tracks?: { element: HTMLMediaElement; meter: AnalyserNode }[];
        }
      ).tracks ?? []) {
        if (element.paused || !element.src.endsWith(path) || !element.loop)
          continue;
        const data = new Float32Array(meter.fftSize);
        meter.getFloatTimeDomainData(data);
        if (data.some((sample) => Math.abs(sample) > 0.001))
          return element.currentTime;
      }
      return 0;
    }, path);
  let downloads = 0;
  await page.route("**/the-long-road.mp3", (route) =>
    ++downloads === 1 ? route.abort("failed") : route.continue(),
  );
  await page.goto("/");
  expect(downloads).toBe(0);
  await page.getByRole("button", { name: "New game" }).click();
  const road = "the-long-road.mp3",
    gates = "the-broken-gate.mp3";
  await expect
    .poll(() => playing(road), { timeout: 10000 })
    .toBeGreaterThan(0.1);
  expect(downloads).toBeGreaterThanOrEqual(2);
  const position = await playing(road);
  expect(await playing(gates)).toBe(0);
  await page.getByText("Begin battle").click();
  await expect
    .poll(() => playing(gates), { timeout: 12000 })
    .toBeGreaterThan(0);
  await expect.poll(() => playing(road)).toBe(0);
  await page.getByText("Portraits", { exact: true }).click();
  await expect(page.locator(".result")).toBeVisible({ timeout: 30000 });
  await expect.poll(() => playing(gates)).toBe(0);
  await expect.poll(() => playing(road)).toBeGreaterThan(position);
});

test("battle keeps sounding through a failed download, then plays alternate takes at 4×", async ({
  page,
}) => {
  test.setTimeout(40000);
  let requests = 0;
  await page.route("**/battle-foley*.mp3*", (route) =>
    ++requests === 1 ? route.abort("failed") : route.continue(),
  );
  await page.addInitScript(() => {
    localStorage.setItem("oathbound.battleSpeed", "4");
    const old = AudioBufferSourceNode.prototype.start;
    const played: { offset: number; length: number; pitch: number }[] = [];
    Object.assign(window, { played });
    AudioBufferSourceNode.prototype.start = function (
      this: AudioBufferSourceNode,
      ...args: number[]
    ) {
      if (this.buffer?.numberOfChannels === 1 && !this.loop)
        played.push({
          length: this.buffer.duration,
          offset: args[1] ?? 0,
          pitch: this.playbackRate.value,
        });
      return Reflect.apply(old, this, args);
    };
  });
  const shots = () =>
    page.evaluate(
      () =>
        (
          window as Window & {
            played: { offset: number; length: number; pitch: number }[];
          }
        ).played,
    );
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).click();
  expect(requests).toBe(0);
  await page.getByText("Begin battle").click();
  await expect
    .poll(async () => (await shots()).filter((x) => x.length < 2).length, {
      timeout: 16000,
    })
    .toBeGreaterThan(0);
  await expect
    .poll(async () => (await shots()).filter((x) => x.length > 60).length, {
      timeout: 14000,
    })
    .toBeGreaterThan(5);
  const clips = (await shots()).filter((x) => x.length > 60);
  expect(new Set(clips.map((c) => c.offset)).size).toBeGreaterThan(3);
  expect(clips.every((c) => c.pitch >= 0.9 && c.pitch <= 1.05)).toBe(true);
  expect(requests).toBe(2);
});

test("decisive strike plays one landing after contact and respects camera controls", async ({
  page,
}) => {
  test.setTimeout(35000);
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    const sounds: number[] = [];
    Object.assign(window, { sounds });
    AudioBufferSourceNode.prototype.start = function (
      ...args: Parameters<typeof start>
    ) {
      if (this.buffer?.sampleRate === 32000 && !this.loop)
        sounds.push(this.buffer.length);
      return start.apply(this, args);
    };
  });
  const canvas = page.locator("canvas").first();
  await page.goto("/scripts/courtyard.html?land=keep&finale");
  await expect(page.locator("#veil")).toHaveCount(0, { timeout: 16000 });
  const seek = page.locator("input").first();
  await seek.fill("580");
  await expect(canvas).toHaveAttribute("data-finisher", /\d+/);
  await expect(canvas).toHaveAttribute("data-kill-camera", "action");
  await page.locator("#camera").click();
  await expect(canvas).not.toHaveAttribute("data-kill-camera", "action");
  await page.locator("#camera").click();
  await page.locator("#speed").click();
  await page.locator("#speed").click();
  await seek.fill("590");
  await expect(canvas).not.toHaveAttribute("data-kill-camera", "action");
  await page.locator("#speed").click();
  await seek.fill("0");
  const count = () =>
    page.evaluate(
      (length) =>
        (window as Window & { sounds: number[] }).sounds.filter(
          (n) => n === length,
        ).length,
      landingFrames,
    );
  expect(await count()).toBe(0);
  await page.locator("#play").click();
  await expect.poll(count, { timeout: 8000 }).toBe(1);
  await page.locator("#play").click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.locator("#veil")).toHaveCount(0, { timeout: 16000 });
  await seek.fill("580");
  await expect(canvas).not.toHaveAttribute("data-kill-camera", "action");
});
