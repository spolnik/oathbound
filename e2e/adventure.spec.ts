import { test, expect, type Page } from "@playwright/test";
import { rollAffixes } from "../src/affixes";
import { fresh, makeGear, makeTreasure, equip, weaponFor } from "../src/game";
import { playOut } from "./battle";

async function setup(
  page: Page,
  jewelry = false,
  bossWins = 0,
  affixes = false,
  runes = false,
) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const s = fresh();
  if (bossWins) s.goldsmith = { wins: bossWins };
  s.gold = 20000;
  s.ore = 400;
  s.xp.fill(2900);
  s.gear = s.team.slice(1).flatMap((owner) =>
    [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
      ...makeGear(slot, set, 6, 5, weaponFor(owner)),
      plus: 16,
      owner,
      main: set,
      subs: [],
    })),
  );
  if (runes) {
    s.runeBook = ["wind"];
    s.gear.unshift(
      ...[0, 1, 2].map((slot) => ({ ...makeGear(slot, 0, 3, 2), owner: 0 })),
    );
  }
  if (affixes) {
    const target = { ...makeGear(0, 0, 6, 0), rank: 5, main: 0 };
    rollAffixes(target, () => 0);
    const donor = { ...makeGear(1, 1, 6, 0), rank: 2, main: 0 };
    rollAffixes(donor, () => 0);
    donor.affixes![0].tier = 1;
    donor.subs[0] = [7, 6];
    s.gear.unshift(target, donor);
  }
  if (jewelry) {
    for (const key of ["signet", "signet", "reliquary", "coalheart"] as const) {
      const g = makeTreasure(key, 3);
      s.gear.push(g);
      equip(s, g, 0);
    }
  }
  await page.goto("/");
  await page.getByText("New game", { exact: true }).waitFor();
  await page.evaluate(async (data) => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const req = indexedDB.open("oathbound");
      req.onsuccess = () => resolve(req.result);
    });
    const tx = db.transaction("game", "readwrite");
    tx.objectStore("game").put({ data, revision: 1 }, "profile");
    await new Promise<void>((resolve) => (tx.oncomplete = () => resolve()));
    db.close();
  }, s);
  await page.reload();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  return errors;
}
for (const width of [390, 1366])
  test("Inspect fitted jewelry at " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 810 });
    const requests: string[] = [];
    await page.route("**/hoard/*.glb", (route) => {
      const item = route.request().url().split("/").at(-1)!;
      requests.push(item);
      return width === 390 && item === "signet.glb"
        ? route.abort()
        : route.continue();
    });
    const errors = await setup(page, true);
    expect(requests).toEqual([]);
    await page.getByRole("button", { name: "Knights", exact: true }).click();
    const canvas = page.locator(".fullKnight canvas");
    await expect(canvas).toHaveAttribute("data-model", "blender");
    expect(requests.sort()).toEqual([
      "coalheart.glb",
      "reliquary.glb",
      "signet.glb",
    ]);
    for (const [index, label] of ["Ring I", "Ring II", "Amulet"].entries()) {
      const button = page.getByRole("button", {
        name: new RegExp("^Inspect " + label + " ·"),
      });
      await button.click();
      await expect(button).toHaveAttribute("aria-pressed", "true");
      await expect(canvas).toHaveAttribute("data-detail", String(7 + index));
      await page
        .locator(".dressing")
        .screenshot({ path: info.outputPath("inspect-" + index + ".jpg") });
    }
    await page.getByRole("button", { name: "Show full knight" }).click();
    await expect(canvas).toHaveAttribute("data-detail", "");
    await page.getByRole("button", { name: "Portrait", exact: true }).click();
    await expect(
      page.getByRole("group", { name: "Inspect jewelry" }),
    ).toHaveCount(0);
    expect(errors).toEqual([]);
  });

for (const width of [390, 1366])
  test("party, forge and wearable gear at " + width, async ({ page }, info) => {
    page.setDefaultTimeout(7500);
    test.setTimeout(80000);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 768 });
    const errors = await setup(page);
    const click = (name: string | RegExp) =>
      page
        .getByRole("button", { name, exact: typeof name === "string" })
        .first()
        .click();
    await click("Choose party");
    await click("Select Rowan");
    await click(/Make leader/);
    await expect(page.locator(".command")).toContainText("Rowan · +6 crit");
    await click("Save party");
    await click("Knights");
    await click("Mastery");
    await click(/Keen edge/);
    await expect(page.locator(".mastery")).toContainText("5 / 6");
    await click("Gear");
    await click("Forge");
    const dialog = page.getByRole("dialog", { name: "Forge" });
    await dialog
      .getByRole("combobox", { name: "Set", exact: true })
      .selectOption("11");
    await click("Sword");
    await dialog.getByLabel("Quality").selectOption("3");
    await click("Preview a roll · Free");
    await expect(dialog.locator(".forgeSample .affixStone")).toHaveCount(6);
    await expect(dialog.locator(".workshopTop")).toContainText("400 ore");
    await click(/Craft ·/);
    await expect(dialog).toContainText("Crafted Bloodmoon Sword");
    await expect(dialog.locator(".forgeSample")).toHaveCount(0);
    await expect(dialog.locator(".affixStone")).toHaveCount(6);
    await click("Rework & dismantle");
    await click(/Reroll ·/);
    await expect(dialog).toContainText("Rerolled");
    await page.screenshot({ path: info.outputPath("smith.png") });
    await click("Close workshop");
    await click(/^Equip · Aldric/);
    await expect(page.locator(".fullKnight canvas")).toHaveAttribute(
      "data-gear",
      "6",
      { timeout: 12000 },
    );
    await click("Loadouts");
    await click(/Save loadout A/);
    await click("Close workshop");
    await click(/^Unequip · Aldric/);
    await click("Loadouts");
    await click("Equip loadout A");
    await click("Close workshop");
    await click("Forge");
    await click("Helm");
    await click(/Craft ·/);
    await click("Close workshop");
    await click(/^Equip · Aldric/);
    await expect(page.locator(".fullKnight canvas")).toHaveAttribute(
      "data-gear",
      "0,6",
    );
    await page.locator(".fullKnight").scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.screenshot({ path: info.outputPath("fitted.png") });
    await click("Gallery");
    await click("Previous character");
    await click("3D model");
    await expect(page.locator("canvas")).toHaveAttribute("data-gear", "0,6");
    await page.reload();
    await click("Continue");
    await click("Knights");
    await click("Gear");
    await expect(page.locator(".slot .gearTile:not(.vacant)")).toHaveCount(7);
    await click("Knights");
    await click("Mastery");
    await expect(page.locator(".mastery")).toContainText("6 / 6");
    await click("Gear");
    await click("Forge");
    await dialog.getByLabel("Quality").selectOption("0");
    await click(/Craft ·/);
    await click("Rework & dismantle");
    await click(/^Dismantle/);
    await click(/^Confirm dismantle/);
    await expect(dialog).toContainText("Dismantled");
    expect(errors).toEqual([]);
  });
for (const [i, title] of [
  "Frozen Cathedral",
  "Necropolis",
  "Ancient Forge",
].entries())
  test(title + " boss, telegraph and spoils", async ({ page }, info) => {
    test.setTimeout(70000);
    const errors = await setup(page);
    const button = (name: string | RegExp) =>
      page
        .getByRole("button", { name, exact: typeof name === "string" })
        .first();
    await button("Dungeons").click();
    await button(new RegExp(title)).click();
    await button("Begin battle").click();
    await expect(page.locator(".field canvas")).toHaveAttribute(
      "data-arena",
      ["cathedral", "necropolis", "forge"][i],
      { timeout: 15000 },
    );
    const waves = page.locator(".waveProgress");
    await expect(waves).toContainText("Wave 1");
    await expect(page.locator(".enemy .fighter")).toHaveCount(4);
    const speed = page.getByTitle("Battle speed");
    await speed.click();
    await speed.click();
    const field = page.locator(".field canvas");
    await expect(field).toHaveAttribute(
      "data-surface",
      ["steps", "graves", "mine"][i],
    );
    await expect(field).toHaveAttribute("data-wave", "2", { timeout: 15000 });
    await expect(field).toHaveAttribute(
      "data-surface",
      ["nave", "tombs", "gates"][i],
    );
    await expect(page.locator(".enemy .fighter")).toHaveCount(4);
    await expect(field).toHaveAttribute("data-wave", "3", { timeout: 15000 });
    await expect(field).toHaveAttribute(
      "data-surface",
      ["ice", "crypt", "forge"][i],
    );
    await speed.click();
    await expect(waves).toContainText("Phase");
    await expect(page.locator(".enemy .fighter")).toHaveCount(i === 1 ? 3 : 1);
    await expect(page.locator(".unitHud").first()).toBeVisible();
    await page.screenshot({ path: info.outputPath("dungeon.png") });
    await playOut(page);
    await expect(page.locator(".result")).toContainText("Victory");
    await expect(page.locator(".prize")).toContainText(
      (i === 2 ? 5 : 1) + " ore",
    );
    const treasure = page.locator(".newTreasure");
    const weapon = ["Vesper", "Thornwake", "Sunderspark"][i];
    await expect(treasure).toContainText(weapon);
    await treasure.getByRole("button", { name: "Inspect in 3D" }).click();
    await expect(treasure.locator("canvas")).toBeVisible();
    await treasure.getByRole("button", { name: "Close 3D" }).click();
    const choose = treasure.getByRole("button", { name: /^Compare loot/ });
    await expect(choose.locator(".face")).toHaveAttribute(
      "title",
      ["Elara", "Rowan", "Gareth"][i],
    );
    await choose.click();
    const roster = page.getByRole("dialog", { name: "Compare loot" });
    await expect(roster.locator(".face").first()).toBeVisible();
    await roster
      .getByRole("button", { name: ["Elara", "Rowan", "Gareth"][i] })
      .click();
    await expect(roster).toBeHidden();
    await treasure.getByRole("button", { name: "Equip now" }).click();
    await expect(treasure).toContainText(["Elara", "Rowan", "Gareth"][i]);
    await button("Next depth").click();
    await expect(button("Depth 2")).toHaveAttribute("aria-pressed", "true");
    expect(errors).toEqual([]);
  });
test("twelve crossings, resume, blessing choices and permanent rewards", async ({
  page,
}, info) => {
  test.setTimeout(240000);
  const errors = await setup(page);
  const button = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" }).first();
  await button("Expedition").click();
  await button("Start expedition").click();
  for (let n = 1; n <= 12; n++) {
    await expect(page.locator(".caravan")).toContainText(
      "Crossing " + n + " / 12",
    );
    if (n % 3 === 2) {
      await page.locator(".crossing.here button.reachable").nth(1).click();
      await page
        .locator(
          ".waypoint .secondary:not(:disabled), .waypoint .blessing:not(:disabled), .waypoint .link",
        )
        .first()
        .click();
      continue;
    }
    await button("Begin battle").click();
    await playOut(page);
    await expect(page.locator(".result")).toContainText("Victory");
    if (n === 12) break;
    await button("Choose blessing").click();
    if (n === 1) {
      await page.reload();
      await button("Continue").click();
      await button("Expedition").click();
      await page.screenshot({ path: info.outputPath("choice.png") });
    }
    const choices = page.locator(".blessing");
    await expect(choices.first()).toBeVisible();
    const best = choices.filter({
      hasText: /Red Chalice|Oathkeeper|Gale|First Light|Eagle Eye|Phoenix/,
    });
    await ((await best.count()) ? best : choices).first().click();
  }
  await expect(page.locator(".result")).toContainText("Expedition complete");
  await button("Return home").click();
  await expect(page.locator(".voyageIntro")).toContainText("1 complete");
  await expect(page.locator(".resources")).toContainText("1,700");
  expect(errors).toEqual([]);
});
for (const [chapter, group, first, entries] of [
  [
    "Chapter V · Monsters",
    "the three sovereigns",
    65,
    ["Ice Queen", "Lich Emperor", "Magma Titan"],
  ],
  [
    "Chapter VI · Elemental Mages",
    "the four tower mages",
    60,
    ["Veyr", "Nivara", "Orren", "Zephyra"],
  ],
] as const)
  test(
    group + " have a rig, a stance and both local voice lines",
    async ({ page }, info) => {
      test.setTimeout(80000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true }).first();
      await page.goto("/");
      await button("Gallery").click();
      await button(chapter).click();
      for (const [i, name] of entries.entries()) {
        await page.getByLabel("Search gallery").fill(name);
        await expect(page.locator(".bioHeader")).toContainText(name);
        if (i === 0) {
          await button("3D model").click();
          await button("Battle stance").click();
        }
        const model = page.locator(".showcase canvas");
        await expect(model).toHaveAttribute("data-model", "blender");
        await expect(model).toHaveAttribute("data-stance", "true");
        await model.screenshot({ path: info.outputPath(name + ".png") });
        for (const take of [0, 1]) {
          const loaded = page.waitForResponse((r) =>
            r.url().endsWith("/voices/" + (i + first) + "-" + take + ".mp3"),
          );
          await button("Battle cry").click();
          expect((await loaded).ok()).toBe(true);
          await expect(model).toHaveAttribute("data-performing", "true");
          await page.waitForTimeout(800);
          await model.screenshot({
            path: info.outputPath(name + "-" + take + ".png"),
          });
          await expect(model).not.toHaveAttribute("data-performing", "true");
        }
      }
      expect(errors).toEqual([]);
    },
  );
for (const width of [390, 1366]) {
  test(
    "Armor fitting, retries and mixed suits at " + width,
    async ({ page }, info) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 810 });
      await page.emulateMedia({
        reducedMotion: width === 390 ? "reduce" : "no-preference",
      });
      const requests: string[] = [];
      let release!: () => void;
      const wait = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route("**/hoard/*.glb", async (route) => {
        const kit = route.request().url().split("/").at(-1)!;
        requests.push(kit);
        if (requests.length === 1) {
          await wait;
          return route.abort();
        }
        return route.continue();
      });
      const errors = await setup(page);
      const button = (name: string | RegExp) =>
        page.getByRole("button", { name, exact: typeof name === "string" });
      await button("Knights").click();
      await button("Forge").click();
      const dialog = page.getByRole("dialog", { name: "Forge" });
      expect(requests).toEqual([]);
      await button("Try on Vanguard armor").click();
      await expect(dialog.getByRole("status")).toContainText(
        "Fitting Vanguard",
      );
      await expect(dialog.locator(".fullKnight")).toBeVisible();
      release();
      await button("3D unavailable · Retry").click();
      const suit = dialog.locator(".armorStage canvas");
      await expect(suit).toHaveAttribute("data-model", "blender");
      await expect(suit).toHaveAttribute("data-gear", "0,1,2,3,4,5");
      await expect(dialog.locator(".fitMessage")).toHaveCount(0);
      await button("Close-up").click();
      await button("Back").click();
      await expect(suit).toHaveAttribute("data-rear", "true");
      await button("Battle stance").click();
      await button("Original").click();
      await expect(suit).toHaveAttribute("data-gear", "");
      await button("Original").click();
      await button("Helm").click();
      await expect(suit).toHaveAttribute("data-gear", "1,2,3,4,5");
      await button("Helm").click();
      await expect(suit).toHaveAttribute("data-gear", "0,1,2,3,4,5");
      await dialog.screenshot({ path: info.outputPath("backplate.jpg") });
      await button("Front").click();
      await dialog.getByLabel("Set", { exact: true }).selectOption("11");
      await expect(suit).toHaveAttribute("data-model", "blender");
      await expect(dialog).toContainText("Eclipse");
      await dialog.screenshot({ path: info.outputPath("armor.jpg") });
      expect(
        await dialog.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThan(2);
      expect(requests).toEqual(["bastion.glb", "bastion.glb", "eclipse.glb"]);
      await button("Back to catalog").click();
      await expect(dialog.getByLabel("Set", { exact: true })).toHaveValue("11");
      await button("Close workshop").click();
      await button("3D").click();
      await expect(page.locator(".dressing canvas")).toHaveAttribute(
        "data-gear",
        "",
      );
      await button(/^Rowan Ranger/).click();
      await expect(page.locator(".dressing canvas")).toHaveAttribute(
        "data-gear",
        "0,1,2,3,4,5,6",
      );
      expect(requests.at(-1)).toBe("pyre.glb");
      expect(errors).toEqual([]);
    },
  );
  test(
    "Forge catalog and weapon restrictions at " + width,
    async ({ page }, info) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 768 });
      const errors = await setup(page);
      const button = (name: string | RegExp) =>
        page.getByRole("button", { name, exact: typeof name === "string" });
      await expect(page.locator("nav button")).toHaveCount(7);
      await button("Dungeons").click();
      await button("Dragon’s Lair").click();
      await expect(page.locator("nav [aria-current]")).toHaveText("Dungeons");
      await button("Back to Dungeons").click();
      await expect(button("Dragon’s Lair")).toBeVisible();
      await button("Knights").click();
      await button("Forge").click();
      const dialog = page.getByRole("dialog", { name: "Forge" });
      await expect(dialog.locator(".patterns button")).toHaveCount(12);
      await expect(dialog.locator(".setPicker option")).toHaveCount(18);
      await button("Previous set").click();
      await expect(dialog).toContainText("Siege Sword");
      await expect(dialog).toContainText("Ancient Forge");
      await button("Mage staff").click();
      await expect(dialog).toContainText("Enemy only");
      await expect(button(/^Craft ·/)).toHaveCount(0);
      await button("Bow").click();
      await expect(dialog).toContainText("Sword required");
      expect(
        await dialog.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThan(2);
      await page.screenshot({ path: info.outputPath("catalog.png") });
      await button(/^Craft ·/).click();
      await expect(dialog).toContainText("Crafted Siege Bow");
      await button("Close workshop").click();
      await expect(button("Sword required")).toBeDisabled();
      await page.getByRole("checkbox", { name: /Only gear/ }).check();
      await expect(
        page.locator(".stash").getByRole("button", { name: /Siege Bow/ }),
      ).toHaveCount(0);
      await button(/^Rowan Ranger/).click();
      await button("Equip · Rowan").click();
      await page.getByRole("checkbox", { name: /Only gear/ }).uncheck();
      await button(/^Aldric Guardian/).click();
      await expect(button("Sword required")).toBeDisabled();
      await button(/^Finn Ranger/).click();
      await button("Transfer · Finn").click();
      await page.reload();
      await button("Continue").click();
      await button("Knights").click();
      await button(/^Finn Ranger/).click();
      await expect(button(/^Bow · Siege/)).toBeVisible();
      expect(errors).toEqual([]);
    },
  );
}

for (const width of [390, 1366])
  test(
    "Gallery hides custom gear without unequipping it at " + width,
    async ({ page }, info) => {
      test.setTimeout(60000);
      await page.setViewportSize({ width, height: width === 390 ? 844 : 768 });
      const errors = await setup(page);
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      const click = (name: string) => button(name).click();
      const model = page.locator(".showcase canvas");
      const slots = "0,1,2,3,4,5,6";
      await click("Gallery");
      await click("3D model");
      await expect(model).toHaveAttribute("data-gear", "");
      await expect(button("Hide gear")).toHaveCount(0);
      await page.locator("#gallery-1").click();
      await expect(model).toHaveAttribute("data-gear", slots);
      await click("Battle stance");
      await model.press("ArrowRight");
      await model.scrollIntoViewIfNeeded();
      await page.screenshot({ path: info.outputPath("equipped.jpg") });
      await click("Hide gear");
      await expect(model).toHaveAttribute("data-gear", "");
      await expect(model).toHaveAttribute("data-stance", "true");
      await page.screenshot({ path: info.outputPath("original.jpg") });
      await click("Portrait");
      await click("Compare artwork and 3D model");
      await expect(model).toHaveAttribute("data-gear", "");
      await expect(model).toHaveAttribute("data-framing", "portrait");
      await page.screenshot({ path: info.outputPath("portrait.jpg") });
      await click("Show gear");
      await expect(model).toHaveAttribute("data-gear", slots);
      await click("Close comparison");
      await click("Hide gear");
      await page.locator("#gallery-2").click();
      await expect(model).toHaveAttribute("data-gear", "");
      await page.reload();
      await click("Continue");
      await click("Gallery");
      await page.locator("#gallery-1").click();
      await click("3D model");
      await expect(model).toHaveAttribute("data-gear", "");
      await click("View in Knights");
      await expect(page.locator(".dressing canvas")).toHaveAttribute(
        "data-gear",
        slots,
      );
      expect(errors).toEqual([]);
    },
  );

for (const width of [390, 1366])
  test("Forge previews campaign heirlooms at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 810 });
    const errors = await setup(page);
    for (const name of ["Knights", "Gear", "Forge", "Heirlooms"])
      await page.getByRole("button", { name, exact: true }).first().click();
    const dialog = page.getByRole("dialog", { name: "Forge" });
    await expect(dialog.getByLabel("Vigil Bell in 3D")).toBeVisible();
    await expect(dialog.locator(".realmChoices button")).toHaveCount(6);
    await dialog.locator(".realmChoices button").last().click();
    await dialog.getByRole("button", { name: /The Last Fang/ }).click();
    await expect(
      dialog.locator('canvas[data-model="heirloom-29"]'),
    ).toBeVisible();
    await dialog.getByLabel("Rotate right").click();
    expect(
      await dialog.evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThan(2);
    if (process.env.REVIEW)
      await page.screenshot({ path: ".cache/forge-" + width + ".jpg" });
    expect(errors).toEqual([]);
  });

for (const width of [390, 1366])
  test(
    "Dungeon relics and saved targets at " + width,
    async ({ page }, info) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 810 });
      const errors = await setup(page);
      const click = (name: string) =>
        page.getByRole("button", { name, exact: true }).first().click();
      const open = async () => {
        for (const name of ["Knights", "Gear", "Forge", "Dungeon relics"])
          await click(name);
      };
      await open();
      const dialog = page.getByRole("dialog", { name: "Forge" });
      for (const name of ["Thornwake", "Sunderspark", "Vesper", "Rimewall"]) {
        await click(name);
        await expect(dialog.getByLabel(name + " in 3D")).toBeVisible();
        await click("Rotate right");
        await click("Reset view");
        expect(
          await dialog.evaluate((el) => el.scrollWidth - el.clientWidth),
        ).toBeLessThan(2);
        await page.screenshot({ path: info.outputPath(name + ".jpg") });
      }
      await click("Target Rimewall");
      await expect(dialog).toContainText("Rimewall · next victory");
      await page.reload();
      await click("Continue");
      await open();
      await expect(dialog).toContainText("Rimewall · next victory");
      await click("Ashwing’s hoard");
      await expect(dialog).toContainText("Cinder Signet · next victory");
      await click("Close workshop");
      await click("Dungeons");
      await page.getByRole("button", { name: /Frozen Cathedral/ }).click();
      await expect(page.locator(".depthCard")).toContainText(
        "Rimewall · next victory",
      );
      expect(errors).toEqual([]);
    },
  );

for (const width of [390, 1366])
  test("Inspect Ashwing’s hoard at " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 768 });
    const errors = await setup(page);
    const click = (name: string) =>
      page.getByRole("button", { name, exact: true }).first().click();
    await click("Knights");
    await click("Gear");
    await click("Forge");
    await click("Ashwing’s hoard");
    const dialog = page.getByRole("dialog", { name: "Forge" });
    const inspect = dialog.locator(".relicView canvas");
    for (const name of [
      "Coalheart",
      "Cinder Signet",
      "Reliquary of Ash",
      "Ashes of the First King",
    ]) {
      await click(name);
      await expect(inspect).toHaveAttribute("aria-label", name + " in 3D");
      await expect(inspect).toBeVisible();
      await page.screenshot({
        path: info.outputPath(name + ".jpg"),
        quality: 95,
      });
      await click("Rotate right");
      await click("Zoom in");
      await click("Zoom out");
      await click("Reset view");
      expect(
        await dialog.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThan(2);
    }
    await click("Target Ashes of the First King");
    await expect(dialog).toContainText(
      "Ashes of the First King · next victory",
    );
    await page.screenshot({ path: ".cache/ashesForge" + width + ".jpg" });
    // The production worker has a verified copy from the first inspection.
    // Evict just that model in this isolated browser to exercise the still view.
    await page.evaluate(async () => {
      for (const name of await caches.keys()) {
        const cache = await caches.open(name);
        await cache.delete("/hoard/signet.glb", { ignoreSearch: true });
      }
    });
    await page.context().route("**/hoard/signet.glb", (route) => route.abort());
    await click("Cinder Signet");
    await expect(dialog.getByRole("status")).toContainText("3D unavailable");
    await expect(dialog.locator(".relicView img")).toBeVisible();
    await click("Equipment catalog");
    await expect(dialog.getByLabel("Set", { exact: true })).toBeVisible();
    await click("Close workshop");
    expect(errors).toEqual([]);
  });

for (const width of [390, 1366])
  test(
    "Dragon bonus and two interchangeable rings at " + width,
    async ({ page }, info) => {
      test.setTimeout(80000);
      await page.setViewportSize({ width, height: width === 390 ? 844 : 810 });
      const errors = await setup(page, true);
      const click = (name: RegExp) =>
        page.getByRole("button", { name }).first().click();
      await click(/^Knights$/);
      await click(/^Gear$/);
      await click(/^Forge$/);
      await click(/^Ashwing’s hoard$/);
      await click(/^Cinder Signet$/);
      await click(/^Target Cinder Signet$/);
      await expect(page.getByRole("dialog")).toContainText(
        "Cinder Signet · next victory",
      );
      await click(/^Close workshop$/);
      await click(/^Dungeons$/);
      await click(/Dragon’s Lair/);
      await click(/^Begin battle/);
      await playOut(page);
      const loot = page.locator(".newTreasure");
      await expect(loot).toContainText("Cinder Signet");
      await click(/^Lock item$/);
      await expect(
        loot.getByRole("button", { name: "Unlock item" }),
      ).toBeVisible();
      await click(/^Inspect in 3D$/);
      await expect(loot.locator("canvas")).toBeVisible();
      await click(/^Close 3D$/);
      const recipient = loot.getByRole("button", { name: /^Compare loot/ });
      await recipient.click();
      const picker = page.getByRole("dialog", { name: "Compare loot" });
      await picker.screenshot({ path: info.outputPath("recipients.jpg") });
      await picker.getByRole("button", { name: "Rowan" }).click();
      await expect(recipient.locator(".face")).toHaveAttribute(
        "title",
        "Rowan",
      );
      await recipient.click();
      await picker.getByRole("button", { name: "Aldric" }).click();
      await loot.getByRole("button", { name: /Ring II/ }).click();
      await loot.screenshot({ path: info.outputPath("hoard-loot.jpg") });
      await click(/^Equip now$/);
      await expect(loot).toContainText("Equipped by Aldric");
      await click(/View in Knights/);
      await click(/^Ring II · Cinder Signet/);
      await expect(page.locator(".equipmentDetails")).toContainText(
        "Unlock item",
      );
      await expect(page.locator(".fullKnight canvas")).toHaveAttribute(
        "data-model",
        "blender",
      );
      await page
        .locator(".dressing")
        .screenshot({ path: info.outputPath("hoard-fitted.jpg") });
      await expect(page.locator(".dressing .slot .namedGear")).toHaveCount(4);
      await page.reload();
      await click(/^Continue/);
      await click(/^Knights$/);
      await click(/^Ring II · Cinder Signet/);
      await expect(page.locator(".equipmentDetails")).toContainText(
        "Unlock item",
      );
      await click(/^Gallery$/);
      await page.getByLabel("Search gallery").fill("Aldric");
      await click(/^3D model$/);
      await click(/^Battle stance$/);
      const canvas = page.locator(".showcase canvas");
      await expect(canvas).toHaveAttribute("data-model", "blender");
      await canvas.screenshot({ path: info.outputPath("hoard-stance.jpg") });
      expect(errors).toEqual([]);
    },
  );

for (const width of [390, 1366])
  test(
    "Goldsmith hunt, triple reward, recut and reload at " + width,
    async ({ page }, info) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 810 });
      const errors = await setup(page, false, 3);
      const click = (name: RegExp) =>
        page.getByRole("button", { name }).first().click();
      await click(/^Knights$/);
      await click(/^Gear$/);
      await click(/^Forge$/);
      await click(/^Goldsmith$/);
      const dialog = page.getByRole("dialog", { name: "Forge" });
      for (const name of [
        "Veiled Moon",
        "Last Vigil",
        "Laurel Heart",
        "North Star",
        "Solstice",
        "Twin Adders",
      ]) {
        await dialog.getByRole("button", { name, exact: true }).click();
        await expect(dialog.getByLabel(name + " in 3D")).toBeVisible();
        await click(/^Rotate right$/);
        expect(
          await dialog.evaluate((el) => el.scrollWidth - el.clientWidth),
        ).toBeLessThan(2);
      }
      await click(/^Target Twin Adders$/);
      await expect(dialog).toContainText("Twin Adders · next victory");
      await page.screenshot({ path: info.outputPath("casting.jpg") });
      await click(/^Close workshop$/);
      await click(/^Dungeons$/);
      await click(/Dragon’s Lair/);
      await expect(
        page.getByText("Goldsmith · Twin Adders · next victory"),
      ).toBeVisible();
      await click(/^Begin battle/);
      await playOut(page);
      const loot = page.locator(".newTreasure");
      await expect(loot).toHaveCount(2);
      await expect(loot.first()).toContainText("Cinder Signet");
      const ring = loot.last();
      await expect(ring).toContainText("Twin Adders");
      await ring.getByRole("button", { name: "Inspect in 3D" }).click();
      await expect(ring.locator("canvas")).toBeVisible();
      await ring.getByRole("button", { name: "Close 3D" }).click();
      await ring.getByRole("button", { name: /Ring II/ }).click();
      await ring.getByRole("button", { name: "Equip now" }).click();
      await expect(ring).toContainText("Equipped by Aldric");
      await click(/View in Knights/);
      await click(/^Ring II · Twin Adders/);
      await page.getByLabel("Filter equipment set").selectOption("-3");
      await click(/^Forge$/);
      await click(/^Rework & dismantle$/);
      const bench = dialog.locator(".cutBench");
      const select = bench.getByLabel("New cut");
      await expect(select.locator("option[value='3']")).toBeDisabled();
      const kept = await bench.locator(".ringChoice button").last().innerText();
      const opt = select.locator("option:enabled:not(:checked)").first();
      const key = await opt.getAttribute("value");
      await select.selectOption(key!);
      await click(/^Recut · 8 ore · 200 gold$/);
      await expect(bench).toContainText("Cut complete");
      const updated = await bench
        .locator(".ringChoice button")
        .first()
        .innerText();
      expect(await bench.locator(".ringChoice button").last().innerText()).toBe(
        kept,
      );
      expect(
        await dialog.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThan(2);
      await page.screenshot({ path: info.outputPath("recut.jpg") });
      await page.reload();
      await click(/^Continue$/);
      await click(/^Knights$/);
      await click(/^Gear$/);
      await click(/^Ring II · Twin Adders/);
      await click(/^Forge$/);
      await click(/^Rework & dismantle$/);
      await expect(select).toHaveValue(key!);
      expect(
        await bench.locator(".ringChoice button").first().innerText(),
      ).toBe(updated);
      expect(await bench.locator(".ringChoice button").last().innerText()).toBe(
        kept,
      );
      await click(/^Goldsmith$/);
      await expect(dialog).toContainText("Twin Adders · 4 wins left");
      expect(errors).toEqual([]);
    },
  );

for (const width of [390, 1366]) {
  test(
    "Match a relic to a recipe without spending until craft at " + width,
    async ({ page }, info) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 810 });
      const errors = await setup(page);
      const click = (name: string) =>
        page.getByRole("button", { name, exact: true }).first().click();
      await click("Knights");
      await click("Forge");
      const dialog = page.getByRole("dialog", { name: "Forge" });
      for (const [name, set] of [
        ["Coalheart", "Inferno"],
        ["Vesper", "Purity"],
        ["Rimewall", "Aegis"],
        ["Sunderspark", "Ravager"],
        ["Thornwake", "Viper"],
      ]) {
        await click(
          name === "Coalheart" ? "Ashwing’s hoard" : "Dungeon relics",
        );
        await click(name);
        const plan = dialog.getByRole("button", {
          name: new RegExp("^Plan " + set + " gauntlets"),
        });
        await expect(plan).toContainText("12 ore");
        if (set === "Viper") {
          await plan.scrollIntoViewIfNeeded();
          await page.screenshot({ path: info.outputPath("pair.jpg") });
        }
        await plan.click();
        await expect(
          dialog.getByRole("heading", { name: set + " Gauntlets" }),
        ).toBeVisible();
        await expect(dialog).toContainText("400 ore");
        expect(
          await dialog.evaluate((el) => el.scrollWidth - el.clientWidth),
        ).toBeLessThan(2);
      }
      await click("Craft · 12 ore · 200 gold");
      await expect(dialog).toContainText("388 ore");
      await expect(dialog).toContainText("Crafted Viper Gauntlets");
      await click("Close workshop");
      await page.reload();
      await click("Continue");
      await click("Knights");
      await click("Gear");
      await expect(
        page
          .locator(".stash")
          .getByRole("button", { name: "Rare Viper Gauntlets +0 Unequipped" }),
      ).toHaveCount(1);
      expect(errors).toEqual([]);
    },
  );
  test(
    "Deep hunts show frostbite and the live vent gauge at " + width,
    { tag: "@workshop" },
    async ({ page }, info) => {
      test.setTimeout(80000);
      await page.setViewportSize({ width, height: width === 390 ? 844 : 810 });
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      await page.goto("/scripts/hunts.html");
      const button = (name: string | RegExp) =>
        page
          .getByRole("button", { name, exact: typeof name === "string" })
          .first();
      await expect(page.locator(".depthDanger")).toContainText(
        "10 direct hits",
      );
      await button("Depth 9").click();
      await expect(page.locator(".depthDanger")).toContainText("9 direct hits");
      await button(/Frozen Cathedral/).click();
      await button("Depth 8").click();
      await expect(page.locator(".depthDanger")).toHaveCount(0);
      await button("Depth 9").click();
      await expect(page.locator(".depthDanger")).toContainText("4%");
      await button("Depth 10").click();
      await expect(page.locator(".depthDanger")).toContainText("6%");
      await page.locator(".depthDanger").scrollIntoViewIfNeeded();
      await page.screenshot({ path: info.outputPath("frost.jpg") });
      await button(/Ancient Forge/).click();
      await button("Begin battle").click();
      const speed = page.getByTitle("Battle speed");
      await speed.click();
      await speed.click();
      const meter = page.getByRole("meter", { name: "Furnace vent" });
      await expect(meter).toHaveAttribute("aria-valuemax", "10", {
        timeout: 45000,
      });
      await expect(meter.locator("[data-hit=true]").first()).toBeVisible();
      await button("Pause").click();
      await page.screenshot({ path: info.outputPath("meter.jpg") });
      const bar = page.locator(".waveProgress");
      expect(
        await bar.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThan(2);
      await button("Play").click();
      await expect(meter).toHaveAttribute("aria-valuemax", "12", {
        timeout: 18000,
      });
      await expect(
        page.getByRole("button", { name: "Back to trials" }),
      ).toBeVisible({ timeout: 20000 });
      await button("Back to trials").click();
      await expect(
        page.getByText("Practice · No rewards or saves"),
      ).toBeVisible();
      expect(errors).toEqual([]);
    },
  );
}

for (const width of [390, 1366])
  test("Reforge a six-affix helm at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 818 });
    const errors = await setup(page, false, 0, true);
    const click = (name: string | RegExp) =>
      page
        .getByRole("button", { name, exact: typeof name === "string" })
        .first()
        .click();
    await click("Knights");
    await click("Gear");
    const selectHelm = () => click(/Mythical Vanguard Helm .*Unequipped/);
    await selectHelm();
    await expect(page.locator(".affixStone")).toHaveCount(6);
    await click("Forge");
    await click("Rework & dismantle");
    const dlg = page.getByRole("dialog", { name: "Forge" });
    await expect(dlg.locator(".affixStone")).toHaveCount(6);
    await dlg.getByLabel("Donor item").selectOption({ index: 1 });
    await expect(dlg.locator(".affixPreview")).toContainText(
      "T1 +6 Resistance",
    );
    await click("Transfer prefix");
    await expect(dlg).toContainText("Permanently destroys");
    await expect(dlg.getByLabel("Workshop item").locator("option")).toHaveCount(
      23,
    );
    await page.screenshot({ path: ".cache/affixTransfer" + width + ".jpg" });
    await click("Cancel transfer");
    await click("Transfer prefix");
    await click("Confirm destruction & transfer");
    await expect(dlg.getByLabel("Workshop item").locator("option")).toHaveCount(
      22,
    );
    await expect(dlg).toContainText("Transferred Resolute");
    await dlg.locator(".affixPanel").scrollIntoViewIfNeeded();
    await page.screenshot({ path: ".cache/affixPanel" + width + ".jpg" });
    expect(
      await dlg.evaluate((d) => d.scrollWidth - d.clientWidth),
    ).toBeLessThan(2);
    await click("Close workshop");
    await click("Lock item");
    await expect(page.getByRole("button", { name: /Sell for/ })).toHaveCount(0);
    await page.reload();
    await click("Continue");
    await click("Knights");
    await click("Gear");
    await selectHelm();
    await expect(page.locator(".affixPanel")).toContainText("Resolute");
    await expect(
      page.getByRole("button", { name: "Unlock item" }),
    ).toBeVisible();
    expect(errors).toEqual([]);
  });

for (const width of [390, 1366])
  test(
    "Polish, fuse, corrupt and reload a legendary at " + width,
    async ({ page }) => {
      test.setTimeout(50000);
      await page.setViewportSize({ width, height: width === 390 ? 844 : 840 });
      const errors = await setup(page);
      const click = (name: string | RegExp) =>
        page
          .getByRole("button", { name, exact: typeof name === "string" })
          .first()
          .click();
      await click("Knights");
      await click("Gear");
      await click("Forge");
      const dialog = page.getByRole("dialog", { name: "Forge" });
      await dialog.getByLabel("Quality").selectOption("2");
      await click("Greaves");
      await click(/^Craft ·/);
      await click("Helm");
      await click(/^Craft ·/);
      await click("Rework & dismantle");
      await click("Polish, fuse & corrupt");
      await click(/^Polish ·/);
      await click("Fusion");
      await dialog
        .getByLabel("Legendary to sacrifice")
        .selectOption({ index: 1 });
      await click(/^Fuse legendaries/);
      await click(/^Confirm sacrifice/);
      await expect(dialog.locator(".oldGold")).toContainText(
        "Crown of the Watch",
      );
      await click("Corrupt");
      await click("Flame");
      await click(/^Corrupt item/);
      const confirm = dialog.getByRole("button", {
        name: /^Confirm corruption/,
      });
      await confirm.scrollIntoViewIfNeeded();
      await page.screenshot({ path: ".cache/seal" + width + ".jpg" });
      await expect(dialog.getByRole("alert")).toBeVisible();
      expect(
        await dialog
          .getByRole("alert")
          .evaluate((el) => getComputedStyle(el).position),
      ).toBe("static");
      expect(
        await dialog.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThan(2);
      await confirm.click();
      const outcome = await dialog.locator(".bloodMark").innerText();
      await expect(dialog.locator(".fateReveal")).toContainText("Corrupted");
      await click("Close workshop");
      await expect(
        page.getByRole("button", { name: /Corrupted · Sealed/ }),
      ).toBeDisabled();
      await click(/^Equip · Aldric/);
      await expect(page.locator(".fullKnight canvas")).toHaveAttribute(
        "data-gear",
        "0",
        { timeout: 12000 },
      );
      await page.reload();
      await click("Continue");
      await click("Knights");
      await click("Gear");
      await click(/Ancient · Corrupted Legendary .*Helm .* Aldric/);
      await expect(page.locator(".equipmentDetails .bloodMark")).toHaveText(
        outcome,
      );
      await expect(page.locator(".equipmentDetails .polished")).toContainText(
        "Quality +5%",
      );
      await click("Forge");
      await click("Rework & dismantle");
      await expect(dialog.locator(".fateReveal")).toContainText("Corrupted");
      await expect(
        dialog.getByRole("button", { name: /^Reroll|^Polish/ }),
      ).toHaveCount(0);
      expect(errors).toEqual([]);
    },
  );

for (const width of [390, 1366])
  test("Etch transfer and reload runes at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 850 });
    const errors = await setup(page, false, 0, false, true);
    const click = (name: string | RegExp) =>
      page
        .getByRole("button", { name, exact: typeof name === "string" })
        .first()
        .click();
    async function visit() {
      for (const action of ["Knights", "Gear", "Forge", "Runes"])
        await click(action);
    }
    await visit();
    const dlg = page.getByRole("dialog", { name: "Forge" });
    await click("Dragonfire");
    await expect(dlg).toContainText("Win a Dragon hunt");
    await click("Windrunner");
    await click(/^Carve link/);
    await expect(dlg).toContainText("Active on Aldric");
    await dlg
      .locator(".runeStone .gearArt")
      .first()
      .evaluate(async (el) => {
        const sprite = new Image();
        sprite.src = getComputedStyle(el).backgroundImage.slice(5, -2);
        await sprite.decode();
      });
    await page.screenshot({ path: ".cache/linksLive" + width + ".jpg" });
    expect(
      await dlg.evaluate((d) => d.scrollWidth - d.clientWidth),
    ).toBeLessThan(2);
    await dlg.getByText("Manage marks", { exact: false }).click();
    const marks = dlg.locator(".runeRow>button");
    await marks.first().click();
    await dlg.getByLabel("Move mark to").selectOption({ index: 1 });
    await click("Move mark · Free");
    await expect(dlg.getByLabel("Move mark to")).toHaveCount(0);
    const moved = await marks.allTextContents();
    await page.reload();
    await click("Continue");
    await visit();
    await dlg.getByText("Manage marks", { exact: false }).click();
    await expect(marks).toHaveText(moved);
    await expect(dlg).toContainText("Active on Aldric");
    await marks.first().click();
    await click("Remove mark");
    await expect(marks).toHaveCount(2);
    await click(/^Confirm removal/);
    await expect(marks).toHaveCount(1);
    await expect(dlg).not.toContainText("Active on Aldric");
    expect(errors).toEqual([]);
  });
