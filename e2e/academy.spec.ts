import { test, expect } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { startWorld, emptyBook } from "../src/kingdom/world";
import type { House } from "../src/kingdom/economy";
function realm(h: House) {
  const book = emptyBook(),
    w = startWorld(0, false, false, h),
    p = w.sides[0];
  book.games[0] = w;
  p.built = [0, 2, 4, 8];
  p.society!.tradition = { path: "civic", rank: 1 };
  p.save.gold = 1500;
  p.wood = 12;
  p.stone = 10;
  return { book, w };
}
for (const width of [1366, 390])
  test(
    "Commission, resume and finish a district at " + width,
    async ({ page }) => {
      test.setTimeout(59000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const { book } = realm("elf");
      await page.setViewportSize({ width, height: width === 390 ? 844 : 818 });
      await seedWorld(page, book);
      const button = (name: string | RegExp) =>
        page
          .getByRole("button", { name, exact: typeof name === "string" })
          .first();
      async function enter() {
        for (const name of ["Kingdoms", "Resume · Day 1", "Castle"])
          await button(name).click({ timeout: 8000 });
      }
      await enter();
      await page.locator(".districtInvite[data-compact=false]").click();
      const panel = page.getByRole("dialog", { name: "Academy district" });
      await button(/Commerce.*Moonseed/).click();
      await button(/Warfare.*Thornwatch/).click();
      await page.waitForTimeout(660);
      expect(
        await panel.evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth + 1 &&
            el.scrollHeight <= el.clientHeight + 1,
        ),
      ).toBe(true);
      await page.screenshot({
        path: ".cache/academy" + width + ".jpg",
        quality: 95,
      });
      await button("Build Thornwatch").click();
      await expect(page.locator(".plotInfo")).toContainText("3 days left");
      await page.reload();
      await enter();
      const lot = page.locator('[data-plot="4"]');
      await expect(lot).toHaveAttribute("data-state", "building");
      await button(/Hire builders · Finish tomorrow/).click();
      await button("End turn").click();
      await expect(lot).toHaveAttribute("data-state", "built", {
        timeout: 12000,
      });
      await button("Plots").click();
      await lot.click();
      await expect(page.locator(".plotInfo")).toContainText("Thornwatch");
      await page.waitForTimeout(730);
      await page.screenshot({
        path: ".cache/academyBuilt" + width + ".jpg",
        quality: 95,
      });
      await page.locator(".plotInfo .districtInvite").click();
      await expect(panel).toContainText("In service");
      await expect(button(/Commerce.*Moonseed/)).toBeDisabled();
      expect(errors).toEqual([]);
    },
  );
test("Build via the 3D valley and inspect the district after dawn", async ({
  page,
}) => {
  test.setTimeout(52000);
  const { book } = realm("goblin");
  await seedWorld(page, book);
  const click = (name: string | RegExp) =>
    page
      .getByRole("button", { name, exact: typeof name === "string" })
      .first()
      .click({ timeout: 10000 });
  for (const name of [
    "Kingdoms",
    "Resume · Day 1",
    "Explore in 3D",
    "Find home castle",
    "Build here",
    "Inspect plot · Academy",
    "Academy district",
    /Commerce.*Cogwheel/,
    "Build Cogwheel Mint",
  ])
    await click(name);
  const panel = page.locator(".cityOrders");
  await expect(panel).toContainText("3 days left");
  await click("Finish tomorrow · 130 gold");
  await click("End turn");
  await expect(panel).toContainText("In service", { timeout: 12000 });
  await expect(panel).toContainText("Cogwheel Mint");
  await page.waitForTimeout(700);
  await page.screenshot({ path: ".cache/academyValley.jpg", quality: 95 });
});

for (const fallback of [false, true])
  test(
    "Inspect district in-game and return to the same selection, fallback " +
      fallback,
    async ({ page }) => {
      test.setTimeout(50000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      if (fallback)
        await page.addInitScript(() =>
          Object.defineProperty(navigator, "gpu", { value: undefined }),
        );
      const { book } = realm("elf");
      await seedWorld(page, book);
      for (const name of ["Kingdoms", "Resume · Day 1", "Castle"])
        await page.getByRole("button", { name, exact: true }).first().click();
      await page.locator(".districtInvite[data-compact=false]").click();
      const panel = page.locator(".districtPicker[open]");
      await panel.getByRole("button", { name: /Warfare.*Thornwatch/ }).click();
      await panel
        .getByRole("button", { name: "Inspect Thornwatch in 3D" })
        .click();
      const canvas = panel.locator("canvas");
      await expect(canvas).toHaveAttribute(
        "data-backend",
        fallback ? "WebGL 2 fallback" : /WebGPU|WebGL 2 fallback/,
        { timeout: 16000 },
      );
      await page.waitForTimeout(500);
      await page.screenshot({
        path: ".cache/inspection" + fallback + ".jpg",
        quality: 94,
      });
      await panel.getByRole("button", { name: "Back to plans" }).click();
      await expect(
        panel.getByRole("button", { name: "Build Thornwatch" }),
      ).toBeEnabled();
      expect(errors).toEqual([]);
    },
  );

test("Keep Thornwatch selected through graphics device loss", async ({
  page,
}) => {
  test.setTimeout(55000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // Simulate an unexpected device loss. Three ignores an intentional destroy().
  await page.addInitScript(() => {
    const proto = (window as Window & { GPUDevice?: { prototype: object } })
      .GPUDevice?.prototype;
    if (!proto) return;
    const lost = Object.getOwnPropertyDescriptor(proto, "lost")?.get;
    if (!lost) return;
    Object.defineProperty(proto, "lost", {
      configurable: true,
      get() {
        const interrupted = new Promise((resolve) => {
          window.addEventListener(
            "interrupt-preview",
            () =>
              resolve({
                reason: "unknown",
                message: "Lost during inspection",
              }),
            { once: true },
          );
        });
        return Promise.race([lost.call(this), interrupted]);
      },
    });
  });
  const { book } = realm("elf");
  await seedWorld(page, book);
  for (const name of ["Kingdoms", "Resume · Day 1", "Castle"])
    await page.getByRole("button", { name, exact: true }).first().click();
  await page.locator(".districtInvite[data-compact=false]").click();
  await page.getByRole("button", { name: /Warfare.*Thornwatch/ }).click();
  await page.locator(".inspectAcademy").click();
  const view = page.locator(".districtInspection canvas");
  await expect(view).toHaveAttribute(
    "data-backend",
    /WebGPU|WebGL 2 fallback/,
    { timeout: 15000 },
  );
  if ((await view.getAttribute("data-backend")) === "WebGPU") {
    await page.screenshot({
      path: ".cache/academy-before-device-loss.jpg",
      quality: 95,
    });
    await page.evaluate(() =>
      window.dispatchEvent(new Event("interrupt-preview")),
    );
    await expect(view).toHaveAttribute("data-backend", "WebGL 2 fallback", {
      timeout: 15000,
    });
  }
  await expect(page.locator(".districtInspection")).toContainText(
    "Drag to rotate",
  );
  await page.screenshot({ path: ".cache/academy-recovered.jpg", quality: 95 });
  await view.dispatchEvent("webglcontextlost");
  await expect(page.locator(".districtInspection")).toContainText(
    "3D unavailable",
  );
  await page.getByRole("button", { name: "Back to plans" }).click();
  await expect(
    page.getByRole("button", { name: "Build Thornwatch" }),
  ).toBeEnabled();
  expect(errors).toEqual([]);
});
