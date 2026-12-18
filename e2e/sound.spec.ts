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
  await button("Mute music and nature sounds").click();
  await expect.poll(signal).toBe("suspended");
  await page.reload();
  await button("New game").click();
  await button("Settings").click();
  expect(await signal()).toBe("silent");
  const slider = page.getByRole("slider", { name: "Music & nature" });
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
