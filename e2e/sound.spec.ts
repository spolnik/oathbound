import { test, expect } from "@playwright/test";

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
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (
      this: AudioBufferSourceNode,
      ...args: number[]
    ) {
      if (this.loop && this.buffer && this.buffer.duration > 50) {
        document.body.dataset.march = "playing";
        this.addEventListener(
          "ended",
          () => (document.body.dataset.march = "ended"),
        );
      }
      return Reflect.apply(start, this, args);
    };
  });
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).click();
  const body = page.locator("body");
  await expect(body).not.toHaveAttribute("data-march", "playing");
  await page.getByText("Begin battle").click();
  await expect(body).toHaveAttribute("data-march", "playing", {
    timeout: 12000,
  });
  await page.getByText("Portraits", { exact: true }).click();
  await expect(page.locator(".result")).toBeVisible({ timeout: 30000 });
  await expect(body).toHaveAttribute("data-march", "ended");
});
