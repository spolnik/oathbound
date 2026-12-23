import { expect, test } from "@playwright/test";
import { startWorld, emptyBook, observed } from "../src/kingdom/world";
import { boardFor } from "../src/kingdom/land";
import { seedWorld } from "./seedKingdom";

test("the painted atlas waits for its artwork before mounting visible armies", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 2, true);
  const book = emptyBook(),
    [ours, theirs] = w.sides;
  w.seenScenes = [0, 1, 2];
  ours.save.roster.push(4);
  ours.companies = [{ id: 1, team: [4], position: ours.position, moves: 2 }];
  const b = boardFor(w);
  theirs.position = b.ids.find(
    (id, k) =>
      b.surface[k] === "road" && id !== ours.position && observed(w, 0, id),
  )!;
  expect(theirs.position).toBeDefined();
  book.games[0] = w;
  book.last = 0;
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await seedWorld(page, book);
  await page.addInitScript(() => {
    const proto = HTMLCanvasElement.prototype,
      original = proto.getContext;
    const created = new Set<HTMLCanvasElement>();
    Object.defineProperty(proto, "getContext", {
      configurable: true,
      value(this: HTMLCanvasElement, ...args: unknown[]) {
        const result = Reflect.apply(original, this, args);
        if (args[0] === "webgl2" && result && !this.isConnected) {
          created.add(this);
          document.documentElement.dataset.offscreen = String(created.size);
        }
        return result;
      },
    });
  });
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/atlas/wilds.webp", async (route) => {
    await held;
    await route.continue();
  });
  try {
    await page.reload();
    await page
      .getByRole("button", { name: /^Continue ·/ })
      .first()
      .click();
    await expect(page.locator(".sceneLoading.survey")).toBeVisible();
    await expect(page.locator(".standardBearer")).toHaveCount(3);
    // Keep the map covered for several frames to catch deferred initialisation.
    await page.waitForTimeout(600);
    await expect(page.locator("html")).not.toHaveAttribute(
      "data-offscreen",
      /\d+/,
    );
    await expect(page.locator(".standardBearer[data-mounted]")).toHaveCount(0);
    release();
    await expect(page.locator(".standardBearer[data-mounted]")).toHaveCount(3, {
      timeout: 15000,
    });
    await expect(page.locator("html")).toHaveAttribute("data-offscreen", "1");
    await expect(page.locator(".enemyStandard canvas")).toBeVisible();
    await expect(page.locator(".stationed canvas")).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    release();
  }
});
