import { simulateVaultLoss } from "./interruptVault";
import { test, expect, type Page } from "@playwright/test";

function monitor(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (m) => {
    if (
      m.type() === "error" ||
      /invalid (shader|bind)|draw failed|error while parsing|validation error|THREE\..*(not compatible|not found|unsupported)/i.test(
        m.text(),
      )
    )
      errors.push(m.text().slice(0, 200));
  });
  return errors;
}

async function start(page: Page) {
  await page.goto("/#ashwing");
  const switcher = page.getByRole("checkbox", { name: /WebGPU lighting/ });
  test.skip(
    !(await page.evaluate(() => !!navigator.gpu)),
    "WebGPU not exposed by browser",
  );
  await switcher.check();
  await page.getByRole("button", { name: "Enter the vault" }).click();
  const canvas = page.locator(".arena canvas");
  await expect(canvas).toHaveAttribute("data-backend", "WebGPU", {
    timeout: 30000,
  });
  await expect(page.getByRole("button", { name: /Move to D3/ })).toBeVisible({
    timeout: 20000,
  });
  return canvas;
}

test("The vault keeps its loading screen until the first GPU frame finishes", async ({
  page,
}) => {
  test.setTimeout(60000);
  const errors = monitor(page);
  await page.addInitScript(() => {
    if (!globalThis.GPUQueue) return;
    const queue = GPUQueue.prototype;
    const finish = queue.onSubmittedWorkDone;
    queue.onSubmittedWorkDone = async function () {
      await finish.call(this);
      document.documentElement.dataset.queued = "true";
      await new Promise<void>((resolve) =>
        window.addEventListener("release-frame", () => resolve(), {
          once: true,
        }),
      );
      queue.onSubmittedWorkDone = finish;
    };
  });
  await page.goto("/#ashwing");
  test.skip(
    !(await page.evaluate(() => !!navigator.gpu)),
    "WebGPU unavailable",
  );
  await page.getByRole("checkbox", { name: /WebGPU lighting/ }).check();
  await page.getByRole("button", { name: "Enter the vault" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-queued", "true", {
    timeout: 35000,
  });
  const loading = page.getByRole("progressbar", {
    name: "Loading battlefield",
  });
  await expect(loading).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("release-frame")));
  await expect(loading).toBeHidden();
  await expect(page.locator(".arena canvas")).toHaveAttribute(
    "data-backend",
    "WebGPU",
  );
  await page.getByRole("button", { name: /Move to D3/ }).click();
  await expect(
    page.getByRole("button", { name: "Moved", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("Native vault · issue an order and hold the forecast through the inferno", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors = monitor(page);
  await page.addInitScript(() =>
    localStorage.setItem("oathbound.battleSpeed", "4"),
  );
  const canvas = await start(page);
  await page.screenshot({ path: ".cache/vaultGPU-live.jpg", quality: 95 });
  await page.getByRole("button", { name: /Move to D3/ }).click();
  await expect(
    page.getByRole("button", { name: "Moved", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: /^Piercing shot/ }).click();
  await page.getByRole("button", { name: /Target Ashwing/ }).click();
  await expect(page.locator(".orderHeader h2")).toHaveText("Aldric");
  await page.getByRole("switch", { name: "Auto battle" }).click();
  await page.waitForFunction(
    () =>
      !!document.querySelector(
        "canvas[data-backend=WebGPU][data-breath=ashwing]",
      ),
    null,
    { timeout: 45000 },
  );
  await page.screenshot({ path: ".cache/vaultGPU-first.jpg", quality: 95 });
  await page.waitForFunction(
    () =>
      !!document.querySelector(
        'canvas[data-backend=WebGPU][data-flight=true][data-hazard="Vault inferno"]',
      ),
    null,
    { timeout: 65000 },
  );
  await page.screenshot({ path: ".cache/vaultGPU-flight.jpg", quality: 95 });
  await expect(canvas).toHaveAttribute("data-backend", "WebGPU");
  await expect(page.getByRole("button", { name: "Fight again" })).toBeVisible({
    timeout: 90000,
  });
  await expect(page.getByRole("heading", { name: "Coalheart" })).toBeVisible();
  await page.getByRole("button", { name: "Fight again" }).click();
  await expect(canvas).toHaveAttribute("data-backend", "WebGPU", {
    timeout: 20000,
  });
  await page.getByRole("button", { name: "Leave trial" }).click();
  expect(errors).toEqual([]);
});

test("Native vault · interrupted device keeps the knight and spent move", async ({
  page,
}) => {
  test.setTimeout(65000);
  const errors = monitor(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await simulateVaultLoss(page);
  const canvas = await start(page);
  await page.getByRole("button", { name: /Move to D3/ }).click();
  const moved = page.getByRole("button", { name: "Moved", exact: true });
  await expect(moved).toBeVisible();
  await page.screenshot({ path: ".cache/vaultGPU-phone.jpg", quality: 95 });
  await page.evaluate(() => window.dispatchEvent(new Event("interrupt-vault")));
  await expect(canvas).toHaveAttribute("data-backend", "WebGL 2", {
    timeout: 18000,
  });
  await expect(moved).toBeVisible();
  await page.getByRole("button", { name: /^Piercing shot/ }).click();
  await page.getByRole("button", { name: /Target Ashwing/ }).click();
  await expect(page.locator(".orderHeader h2")).toHaveText("Aldric");
  expect(errors).toEqual([]);
});

test("Vault · no WebGPU adapter falls back before the first order", async ({
  page,
}) => {
  test.setTimeout(55000);
  const errors = monitor(page);
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "gpu", {
      value: { requestAdapter: async () => null },
    }),
  );
  await page.goto("/#ashwing");
  await page.getByRole("checkbox", { name: /WebGPU lighting/ }).check();
  await page.getByRole("button", { name: "Enter the vault" }).click();
  await expect(page.locator(".arena canvas")).toHaveAttribute(
    "data-backend",
    "WebGL 2",
    { timeout: 30000 },
  );
  await expect(page.getByRole("button", { name: /Move to D3/ })).toBeVisible({
    timeout: 15000,
  });
  expect(errors).toEqual([]);
});

test(
  "WebGPU renders the vault once per pose, including same-frame seeks and camera changes",
  { tag: "@workshop" },
  async ({ page }) => {
    test.setTimeout(50000);
    const errors = monitor(page);
    await page.goto("/scripts/courtyard.html?vault&webgpu");
    test.skip(
      !(await page.evaluate(() => !!navigator.gpu)),
      "WebGPU unavailable",
    );
    await expect(page.locator("canvas")).toHaveAttribute(
      "data-backend",
      "WebGPU",
      { timeout: 30000 },
    );
    await expect(page.locator("#veil")).toHaveCount(0, { timeout: 30000 });
    const passes = await page.evaluate(() => {
      // A shadow pass and a lit battlefield contain hundreds of draws each.
      // The bloom filter and final composite use small fullscreen passes.
      const encoder = GPURenderPassEncoder.prototype;
      const counts = new Map<GPURenderPassEncoder, number>();
      for (const key of ["draw", "drawIndexed"] as const) {
        const original = encoder[key];
        encoder[key] = function (
          this: GPURenderPassEncoder,
          ...args: Parameters<typeof original>
        ) {
          counts.set(this, (counts.get(this) ?? 0) + 1);
          return Reflect.apply(original, this, args);
        };
      }
      const slider = document.querySelector("input")!;
      function sample(command: string) {
        counts.clear();
        if (command.startsWith("#"))
          document.querySelector<HTMLButtonElement>(command)!.click();
        else {
          slider.value = command;
          slider.dispatchEvent(new Event("input"));
        }
        return [...counts.values()].filter((n) => n > 100);
      }
      return ["0", "550", "#angle", "#camera", "#zoom", "860"].map(sample);
    });
    for (const largePasses of passes) {
      expect(largePasses.length).toBeGreaterThanOrEqual(1);
      expect(largePasses.length).toBeLessThanOrEqual(2);
    }
    expect(errors).toEqual([]);
  },
);

for (const backend of ["WebGPU", "WebGL 2"])
  test(
    backend + " · overhead detail returns after zooming into the vault",
    async ({ page }) => {
      test.setTimeout(80000);
      const errors = monitor(page);
      await page.setViewportSize({
        width: backend === "WebGPU" ? 1366 : 390,
        height: 844,
      });
      // Read the largest indexed draw so the test catches a renderer
      // retaining the previous geometry after the camera changes.
      await page.addInitScript((gpu) => {
        const counter = window as Window & { peakDraw?: number };
        function record(count: number) {
          counter.peakDraw = Math.max(counter.peakDraw ?? 0, count);
        }
        if (gpu) {
          const proto = globalThis.GPURenderPassEncoder?.prototype;
          if (!proto) return;
          const draw = proto.drawIndexed;
          proto.drawIndexed = function (count, ...rest) {
            record(count);
            draw.call(this, count, ...rest);
          };
        } else {
          const proto = WebGL2RenderingContext.prototype;
          const draw = proto.drawElements;
          proto.drawElements = function (mode, count, type, offset) {
            record(count);
            draw.call(this, mode, count, type, offset);
          };
        }
      }, backend === "WebGPU");
      const peak = () =>
        page.evaluate(async () => {
          const counter = window as Window & { peakDraw?: number };
          counter.peakDraw = 0;
          for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame);
          return counter.peakDraw;
        });
      const canvas = page.locator(".arena canvas");
      if (backend === "WebGPU") await start(page);
      else {
        await page.goto("/#ashwing");
        await page.getByRole("checkbox", { name: /WebGPU lighting/ }).uncheck();
        await page.getByRole("button", { name: "Enter the vault" }).click();
      }
      await expect(canvas).toHaveAttribute("data-backend", backend, {
        timeout: 30000,
      });
      const zoom = async (dir: string, n: number) => {
        const button = page.getByRole("button", {
          name: "Zoom " + dir,
          exact: true,
        });
        for (let i = 0; i < n; i++) await button.click();
      };
      await expect(canvas).toHaveAttribute("data-detail", "board");
      const overhead = await peak();
      expect(overhead).toBeGreaterThan(0);
      await zoom("in", 3);
      await expect(canvas).toHaveAttribute("data-detail", "full");
      expect(await peak()).toBeGreaterThan(overhead);
      await page.screenshot({ path: ".cache/boardZoom" + backend + ".jpg" });
      await zoom("out", 3);
      await expect(canvas).toHaveAttribute("data-detail", "board");
      expect(await peak()).toBe(overhead);
      await page.getByRole("button", { name: /Move to D3/ }).click();
      await expect(
        page.getByRole("button", { name: "Moved", exact: true }),
      ).toBeVisible();
      expect(errors).toEqual([]);
    },
  );
