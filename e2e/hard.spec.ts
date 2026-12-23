import { test, expect, type Page } from "@playwright/test";
import { fresh, chapters, scenery } from "../src/game";
import { playOut } from "./battle";

async function profile(
  page: Page,
  chapter = 0,
  tower = 100,
  hardTower?: number,
) {
  const save = fresh();
  save.tower = tower;
  if (hardTower !== undefined) {
    save.hardTower = hardTower;
    save.towerHard = true;
  }
  save.dragon = 15;
  save.cleared = chapter * 5;
  save.xp.fill(2900);
  save.gear = save.team.flatMap((owner) =>
    [2, 0, 1, 1, 2, 3].map((main, slot) => ({
      owner,
      slot,
      main,
      id: owner + "-" + slot,
      plus: 16,
      tier: 6,
      rank: 4,
      set: [2, 2, 1, 1, 0, 0][slot],
      subs: [],
    })),
  );
  if (tower < 100) {
    save.gear = [];
    save.xp.fill((4 + Math.floor(tower * 0.45)) * 100);
  }
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).waitFor();
  await page.evaluate(async (data) => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const r = indexedDB.open("oathbound");
      r.onsuccess = () => resolve(r.result);
    });
    const tx = db.transaction("game", "readwrite");
    tx.objectStore("game").put({ data, revision: 1 }, "profile");
    await new Promise<void>((resolve) => (tx.oncomplete = () => resolve()));
    db.close();
  }, save);
  await page.reload();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
}
for (const [chapter, name] of chapters.entries())
  test(name + " loads its own battlefield", async ({ page }, info) => {
    await profile(page, chapter);
    await page.getByRole("button", { name: /^Begin battle/ }).click();
    await expect(page.locator(".field canvas")).toHaveAttribute(
      "data-arena",
      "chapter-" + (chapter + 1),
      { timeout: 15000 },
    );
    await expect(page.locator(".field canvas")).toHaveAttribute(
      "data-surface",
      scenery[chapter],
    );
    await expect(page.locator(".unitHud").first()).toBeVisible();
    await page.screenshot({
      path: info.outputPath("chapter" + chapter + ".png"),
    });
  });
for (const width of [390, 1366])
  for (const mode of ["Tower", "Dragon"] as const)
    test("Hard " + mode + " at " + width, async ({ page }, info) => {
      test.setTimeout(80000);
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });
      await page.setViewportSize({ width, height: width === 390 ? 844 : 768 });
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      await profile(page);
      if (mode === "Dragon") {
        await button("Dungeons").click();
        await button("Dragon’s Lair").click();
      } else await button("Tower").click();
      await button("Hard").click();
      await expect(button("Hard")).toHaveAttribute("aria-pressed", "true");
      if (mode === "Tower") {
        await expect(
          page.locator(".landing[aria-pressed=true] .face"),
        ).toHaveCount(6);
        await expect(page.locator(".foes .face")).toHaveCount(6);
        await page.getByRole("switch", { name: "Auto battle" }).click();
      } else {
        await expect(page.locator(".huntArt")).toHaveAttribute(
          "alt",
          "Black Ashwing",
        );
        await page.getByText(/^Drop rates/).click();
        await expect(page.locator(".dropOdds")).toContainText("Legendary");
      }
      await page.screenshot({
        path: info.outputPath(mode + "map" + width + ".png"),
        fullPage: true,
      });
      if (mode === "Dragon") {
        await button("3D model").click();
        await expect(page.locator(".huntView canvas")).toHaveAttribute(
          "data-model",
          "blender",
        );
        await page.waitForTimeout(350);
        await page.screenshot({
          path: info.outputPath("black" + width + ".png"),
          fullPage: true,
        });
      }
      await button("Begin battle").click();
      const arena = page.locator(".arena");
      await expect(arena.locator("canvas")).toHaveAttribute(
        "data-arena",
        mode === "Tower" ? "tower" : "cavern",
        { timeout: 15000 },
      );
      await expect(arena.locator("canvas")).toHaveAttribute(
        "data-surface",
        mode === "Tower" ? "court" : "trail",
      );
      await expect(arena.locator(".unitHud.hostile:visible")).toHaveCount(
        mode === "Tower" ? 6 : 4,
      );
      if (mode === "Tower") {
        await expect(arena.locator(".orders")).toBeVisible({ timeout: 15000 });
        await expect(arena.locator(".enemy .fighter")).toHaveCount(6);
      }
      await page.screenshot({ path: info.outputPath(mode + width + ".png") });
      if (mode === "Tower") {
        // Rowan opens five hexes from the first guard and eight from the last.
        // Tapping a locked bar must explain the range and preserve her order.
        const bars = arena.locator(".unitHud.hostile");
        const meters = arena.locator(".enemy meter");
        const tapBar = async (slot: number) => {
          const box = (await bars.nth(slot).boundingBox())!;
          await page.mouse.click(box.x + box.width / 2, box.y + 6);
        };
        await expect(bars.last().locator(".reachBadge")).toHaveAttribute(
          "data-reachable",
          "false",
        );
        await tapBar(5);
        await expect(arena.locator(".aimGroup")).toContainText("8 away");
        await expect(meters.last()).toHaveAttribute(
          "value",
          (await meters.last().getAttribute("max"))!,
        );
        await expect(bars.first().locator(".reachBadge")).toHaveAttribute(
          "data-reachable",
          "true",
        );
        const full = (await meters.first().getAttribute("max"))!;
        await tapBar(0);
        await expect(meters.first()).not.toHaveAttribute("value", full);
        await arena.getByRole("switch", { name: "Auto battle" }).click();
      }
      await playOut(page);
      await expect(page.locator(".opposition .score")).toHaveCount(
        mode === "Tower" ? 6 : 9,
      );
      await expect(page.locator(".result h1")).toHaveText("Victory");
      await button(mode === "Tower" ? "Next floor" : "Next hunt").click();
      await page.reload();
      await button("Continue").click();
      if (mode === "Dragon") {
        await button("Dungeons").click();
        await button("Dragon’s Lair").click();
      } else await button("Tower").click();
      await expect(button("Hard")).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator(".stageTitle h2")).toContainText(
        mode === "Tower" ? "Floor 2" : "Hunt 2",
      );
      await button("Normal").click();
      await expect(page.locator(".stageTitle h2")).toContainText(
        mode === "Tower" ? "Floor 100" : "Hunt 15",
      );
      expect(errors).toEqual([]);
    });

for (const [i, effect] of ["burn", "freeze", "shield", "shock"].entries()) {
  test("Tower wardens · " + effect, async ({ page }, info) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const hard = i === 3;
    const floor = i * 10 + 10;
    await page.setViewportSize(
      i === 1 ? { width: 390, height: 844 } : { width: 1366, height: 840 },
    );
    await page.addInitScript(() => {
      localStorage.setItem("oathbound.battleSpeed", "1");
      // Keep combat rolls near 0.42 while letting Three.js assign distinct
      // material and texture UUIDs to the mages and their effects.
      let seed = 42;
      Math.random = () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return 0.41 + 0.02 * (seed / 2 ** 32);
      };
    });
    await profile(
      page,
      0,
      hard ? 100 : floor - 1,
      hard ? floor - 1 : undefined,
    );
    await page.getByRole("button", { name: "Tower", exact: true }).click();
    await expect(page.locator(".stageTitle h2")).toContainText(
      "Floor " + floor,
    );
    await expect(page.locator(".foes .face")).toHaveCount(hard ? 6 : 3);
    await expect(page.locator('.foes [title="Vesperwing"]')).toHaveCount(2);
    await expect(page.locator(".rewards")).toContainText("500");
    await page.screenshot({
      path: info.outputPath(effect + "-map.png"),
      fullPage: true,
    });
    await page
      .getByRole("button", { name: "Begin battle", exact: true })
      .click();
    await expect(page.locator(".unitHud")).toHaveCount(hard ? 10 : 7, {
      timeout: 15000,
    });
    const badge = page.locator(".unitHud ." + effect).first();
    await expect(badge).toBeVisible({ timeout: 20000 });
    if (i === 1 || i === 3) await expect(badge).toHaveClass(/control/);
    if (i === 2)
      await expect(page.locator(".unitHud .hpShield").first()).toBeVisible();
    await page.screenshot({ path: info.outputPath(effect + "-battle.png") });
    expect(errors).toEqual([]);
  });
}
test("Tower magic keeps moving during manual targeting without advancing the turn", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && message.text().includes("Shader"))
      errors.push(message.text());
  });
  await page.addInitScript(() =>
    localStorage.setItem("oathbound.autoBattle", "off"),
  );
  await profile(page, 0, 9);
  await page.getByRole("button", { name: "Tower", exact: true }).click();
  await page.getByRole("button", { name: "Begin battle", exact: true }).click();
  const actor = page.locator(".orderHeader h2");
  await expect(actor).toBeVisible({ timeout: 15000 });
  const name = await actor.innerText();
  const field = page.locator(".arena canvas");
  const first = await field.screenshot();
  await page.waitForTimeout(500);
  expect(first.equals(await field.screenshot())).toBe(false);
  await expect(actor).toHaveText(name);
  await expect(
    page.locator(".arena").getByRole("switch", { name: "Auto battle" }),
  ).not.toBeChecked();
  expect(errors).toEqual([]);
});

test("Mage battle at 4× keeps the party steady through consecutive damage ticks", async ({
  page,
}) => {
  test.setTimeout(50000);
  await page.addInitScript(() => {
    localStorage.setItem("oathbound.battleSpeed", "4");
    let seed = 23;
    Math.random = () =>
      0.4 +
      0.03 * ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  });
  await profile(page, 0, 9);
  await page.getByRole("button", { name: "Tower", exact: true }).click();
  await page.getByRole("button", { name: "Begin battle" }).click();
  await expect(page.getByTitle("Battle speed")).toHaveText("4×");
  await expect(page.locator(".arena canvas")).toHaveAttribute(
    "data-arena",
    "tower",
    { timeout: 15000 },
  );
  const readout = await page.evaluate(
    () =>
      new Promise<{ count: number; worst: number; resize: number }>(
        (resolve) => {
          let resize = 0,
            priorHeight = 0;
          let count = 0,
            worst = 0,
            last = "",
            previous: number[] = [];
          const until = performance.now() + 22000;
          const poll = () => {
            const arena = document.querySelector<HTMLElement>(".arena");
            const tick = arena?.dataset.tick;
            const height = arena?.querySelector("canvas")?.clientHeight ?? 0;
            if (height && priorHeight && (tick === "burn" || tick === "poison"))
              resize = Math.max(resize, Math.abs(height - priorHeight));
            priorHeight = height;
            const label = arena?.querySelector(".log h2")?.textContent ?? "";
            if ((tick === "burn" || tick === "poison") && arena) {
              const xs = Array.from(
                arena.querySelectorAll<HTMLElement>(".unitHud.ally"),
              ).map((e) => new DOMMatrix(e.style.transform).m41);
              if (label === last) {
                count++;
                xs.forEach((v, i) => {
                  worst = Math.max(worst, Math.abs(v - previous[i]));
                });
              }
              last = label;
              previous = xs;
            } else last = "";
            if (count >= 12 || !arena || performance.now() >= until)
              resolve({ count, worst, resize });
            else requestAnimationFrame(poll);
          };
          poll();
        },
      ),
  );
  expect(readout.count).toBeGreaterThan(0);
  expect(readout.resize).toBe(0);
  expect(readout.worst).toBeLessThanOrEqual(2);
});

test("Black Ashwing uses WebGPU through the trail, gates and obsidian lair on a narrow screen", async ({
  page,
}) => {
  test.setTimeout(155000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (
      msg.type() === "error" ||
      /invalid (shader|bind)|draw failed|error while parsing|validation error|THREE\..*(not compatible|not found|unsupported)/i.test(
        msg.text(),
      )
    )
      errors.push(msg.text().slice(0, 200));
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    localStorage.setItem("oathbound.graphics", "Performance");
    localStorage.setItem("oathbound.dragonLighting", "webgpu");
    localStorage.setItem("oathbound.battleSpeed", "4");
  });
  await profile(page);
  test.skip(
    !(await page.evaluate(() => !!navigator.gpu)),
    "WebGPU unavailable",
  );
  for (const name of ["Dungeons", "Dragon’s Lair", "Hard", "Begin battle"])
    await page.getByRole("button", { name, exact: true }).click();
  const field = page.locator(".arena canvas[data-backend=WebGPU]");
  for (const surface of ["trail", "wyrm", "obsidian"]) {
    await expect(field).toHaveAttribute("data-surface", surface, {
      timeout: 45000,
    });
    await expect(field).toHaveAttribute("data-graphics", "Performance");
    await page.waitForTimeout(800);
    await page.screenshot({
      path: ".cache/obsidian-" + surface + ".jpg",
      quality: 94,
    });
  }
  await expect(page.locator(".result h1")).toHaveText("Victory", {
    timeout: 55000,
  });
  expect(errors).toEqual([]);
});

test.describe("Vesperwing membranes", () => {
  test.use({ serviceWorkers: "block" });
  for (const damaged of [false, true])
    test(
      damaged
        ? "the pair shares a PNG fallback"
        : "the pair shares its wing texture",
      async ({ page }) => {
        const requests: string[] = [];
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(e.message));
        page.on("request", (r) => {
          const file = new URL(r.url()).pathname.split("/").at(-1)!;
          if (/^(VenomWing|WyrmWing)\./.test(file)) requests.push(file);
        });
        if (damaged)
          await page.route("**/VenomWing.ktx2", (r) =>
            r.fulfill({ body: "truncated" }),
          );
        await profile(page, 0, 9);
        const compressed = await page.evaluate(
          () =>
            !!document
              .createElement("canvas")
              .getContext("webgl2")
              ?.getExtension("EXT_texture_compression_bptc"),
        );
        await page.getByRole("button", { name: "Tower", exact: true }).click();
        await page.getByRole("button", { name: "Begin battle" }).click();
        await expect(page.locator(".arena canvas")).toHaveAttribute(
          "data-arena",
          "tower",
          { timeout: 15000 },
        );
        await expect(page.locator(".unitHud")).toHaveCount(7);
        expect(requests).toEqual([
          ...(compressed ? ["VenomWing.ktx2"] : []),
          ...(!compressed || damaged ? ["VenomWing.png"] : []),
        ]);
        expect(errors).toEqual([]);
      },
    );
});
