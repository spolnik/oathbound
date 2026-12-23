import { test, expect } from "@playwright/test";
import { simulateVaultLoss } from "./interruptVault";
import { seedWorld } from "./seedKingdom";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { emptyBook } from "../src/kingdom/world";
import { makeTreasure, xpAtLevel } from "../src/game";

type GateTrace = {
  crossing: boolean;
  bytes: number;
  lateEffects: number;
  flames: number;
  smoke: number;
};
type GateWindow = Window & { gateTrace?: GateTrace };

for (const variant of [
  "WebGL 2",
  "WebGPU",
  "Interrupted WebGPU",
  "Portrait WebGPU",
])
  test(
    variant + " Grand dragon hunt · both gates, tactical wave and saved hoard",
    async ({ page }) => {
      test.setTimeout(155000);
      const portrait = variant === "Portrait WebGPU";
      const backend = portrait ? "WebGPU" : variant;
      if (portrait) {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.addInitScript(() =>
          localStorage.setItem("oathbound.graphics", "Performance"),
        );
      }
      // The interrupted party already owns the first two treasures.
      const reward = backend === "Interrupted WebGPU" ? "reliquary" : "signet";
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (
          m.type() === "error" ||
          /invalid (shader|bind)|draw failed|error while parsing|validation error|THREE\..*(not compatible|not found|unsupported)/i.test(
            m.text(),
          )
        )
          errors.push(m.text().slice(0, 200));
      });
      const w = newCampaign(0, "grand", false, "Ember"),
        lord = w.sides[0],
        s = lord.save;
      for (const id of s.team) s.xp[id] = xpAtLevel(s, 45);
      if (backend === "Interrupted WebGPU") {
        for (const key of ["ashes", "coalheart", "signet"] as const) {
          const gear = makeTreasure(key, 4, () => 0.5);
          gear.owner = key === "signet" ? s.team[1] : s.team[0];
          gear.plus = 16;
          s.gear = s.gear.filter(
            (g) => g.owner !== gear.owner || g.slot !== gear.slot,
          );
          s.gear.push(gear);
        }
      }
      const at = w.map.findIndex((v) => v.kind === "D");
      lord.firstClears = [at];
      lord.moves = 0;
      const book = emptyBook();
      book.games[0] = w;
      book.last = 0;
      await seedWorld(page, book);
      if (backend === "Interrupted WebGPU") await simulateVaultLoss(page);
      if (backend !== "WebGL 2") {
        test.skip(
          !(await page.evaluate(() => !!navigator.gpu)),
          "WebGPU unavailable",
        );
        await page
          .getByRole("button", { name: "Graphics", exact: true })
          .click();
        const lighting = page.getByRole("checkbox", {
          name: /WebGPU lighting for dragon battles/,
        });
        await expect(lighting).not.toBeChecked();
        await lighting.check();
        await page.getByRole("button", { name: "Done", exact: true }).click();
      }
      if (backend === "WebGPU") {
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await page.addInitScript(() => {
          const trace: GateTrace = {
            crossing: false,
            bytes: 0,
            lateEffects: 0,
            flames: 0,
            smoke: 0,
          };
          (window as GateWindow).gateTrace = trace;
          const gate = () =>
            document.querySelector('canvas[data-wave="2"][data-travel]');
          const device = GPUDevice.prototype;
          const buffer = device.createBuffer;
          device.createBuffer = function (descriptor) {
            if (gate()) trace.bytes += Number(descriptor.size);
            return buffer.call(this, descriptor);
          };
          const pipeline = device.createRenderPipeline;
          device.createRenderPipeline = function (descriptor) {
            const label = descriptor.label ?? "";
            if (
              label.includes("torch-flame") ||
              label.includes("torch-smoke")
            ) {
              if (label.includes("torch-flame")) trace.flames++;
              else trace.smoke++;
              if (gate()) trace.lateEffects++;
            }
            return pipeline.call(this, descriptor);
          };
          const submit = GPUQueue.prototype.submit;
          GPUQueue.prototype.submit = function (commands) {
            if (gate()) trace.crossing = true;
            return submit.call(this, commands);
          };
        });
      }
      await page.reload();
      // Graphics settings have their own signet preview before the reload.
      let previews = 0;
      page.on("request", (request) => {
        if (new URL(request.url()).pathname === "/hoard/" + reward + ".glb")
          previews++;
      });
      const go = async () =>
        await page
          .getByRole("button", { name: /^Continue ·/ })
          .first()
          .click();
      await go();
      await page.getByRole("button", { name: /Gear hunts · 1 of 1/ }).click();
      await page
        .getByRole("button", { name: "Replay · 1 AP · 0 MP" })
        .first()
        .click();
      const speed = page.getByTitle("Battle speed");
      await speed.click();
      await speed.click();
      const field = page.locator("canvas[data-auto]");
      for (const wave of ["1", "2", "3"]) {
        await expect(field).toHaveAttribute("data-wave", wave, {
          timeout: 35000,
        });
        const recover = backend === "Interrupted WebGPU";
        await expect(field).toHaveAttribute(
          "data-backend",
          recover ? (wave === "3" ? "WebGL 2" : "WebGPU") : backend,
        );
        if (recover && wave === "2") {
          await page.evaluate(() =>
            window.dispatchEvent(new Event("interrupt-vault")),
          );
          await expect(field).toHaveAttribute("data-backend", "WebGL 2", {
            timeout: 20000,
          });
          await expect(field).toHaveAttribute("data-wave", "2");
        }
        await expect(field).toHaveAttribute(
          "data-surface",
          ["trail", "wyrm", "ashwing"][Number(wave) - 1],
          { timeout: 10000 },
        );
        if (backend === "WebGPU")
          await page.screenshot({
            path:
              ".cache/dragon-" +
              (portrait ? "portrait-" : "") +
              "wave-" +
              wave +
              ".jpg",
            quality: 94,
          });
      }
      if (backend === "WebGPU") {
        const trace = await page.evaluate(
          () => (window as GateWindow).gateTrace!,
        );
        expect(trace.crossing).toBe(true);
        expect(trace.flames).toBeGreaterThan(0);
        expect(trace.smoke).toBeGreaterThan(0);
        expect(trace.lateEffects).toBe(0);
        // Allow small dynamic buffers, but never upload the whole wave on the march.
        expect(trace.bytes).toBeLessThan(1024 * 1024);
      }
      await expect(page.locator(".arena.inVault")).toBeVisible();
      await expect.poll(() => previews).toBe(1);
      await expect(page.locator(".result")).toHaveCount(0);
      await expect(page.locator(".result")).toContainText("Victory", {
        timeout: 50000,
      });
      await expect(
        page
          .getByRole("dialog", { name: "Battle results" })
          .getByRole("heading", {
            name: reward === "signet" ? "Cinder Signet" : "Reliquary of Ash",
            exact: true,
          })
          .first(),
      ).toBeVisible();
      await expect(
        page.locator(".vaultDrop canvas[data-model=" + reward + "]"),
      ).toBeVisible();
      await expect(
        page.locator(".vaultDrop canvas[data-model=" + reward + "]"),
      ).toHaveAttribute("data-reveal", "ready", { timeout: 12000 });
      expect(previews).toBe(1);
      await page.screenshot({ path: ".cache/vault-real-" + backend + ".jpg" });
      await page.getByRole("button", { name: "Return to map" }).click();
      await page.reload();
      await go();
      await expect(
        page.getByRole("button", { name: /Gear hunts · 0 of 1/ }),
      ).toBeVisible();
      const saved = await page.evaluate(async () => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open("oathbound");
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        try {
          return await new Promise<typeof s>((resolve, reject) => {
            const record = db
              .transaction("game")
              .objectStore("game")
              .get("kingdoms-v2");
            record.onsuccess = () =>
              resolve(record.result.data.games[0].sides[0].save);
            record.onerror = () => reject(record.error);
          });
        } finally {
          db.close();
        }
      });
      expect(saved.hoard?.wins).toBe(1);
      expect(saved.gear.filter((g) => g.treasure === reward)).toHaveLength(1);
      if (backend === "Interrupted WebGPU")
        expect(
          saved.gear.filter((g) => g.treasure && g.owner !== null),
        ).toHaveLength(3);
      expect(errors).toEqual([]);
    },
  );
test("Reduced motion and the portrait map keep tactical movement available", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#ashwing");
  await page.getByRole("button", { name: "Enter the vault" }).click();
  await page.getByRole("button", { name: "Portraits", exact: true }).click();
  await page.getByRole("button", { name: /Move to D3/ }).click();
  await page.getByRole("button", { name: /Piercing shot/ }).click();
  await page.getByRole("button", { name: "Target Ashwing" }).click();
  await expect(page.locator(".orderHeader h2")).toHaveText("Aldric");
  await page.getByRole("button", { name: "Brace" }).click();
  await expect(page.locator(".orderHeader h2")).toHaveText("Gareth");
});
