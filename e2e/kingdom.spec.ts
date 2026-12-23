import { newCampaign } from "../src/kingdom/grandKingdoms";
import { trade } from "../src/kingdom/warfare";
import { iceRoads } from "../src/kingdom/iceRoads";
import { charterWar } from "../tests/charterWar";
import { test, expect, type Page } from "@playwright/test";
import { muster as clanVoices, clans, belfry } from "../src/kingdom/cinder";
import { readFile } from "node:fs/promises";
import { readBookmark } from "../src/kingdom/archives";
import { refreshHall } from "../src/kingdom/tavern";
import { quota, halls, junctions, foundry, forges } from "../src/kingdom/karth";
import { playOut } from "./battle";
import { campaign, production } from "../src/kingdom/realms";
import {
  emptyBook,
  startWorld,
  requiredWins,
  navigation,
} from "../src/kingdom/world";
import { makeGear, weaponFor, xpAtLevel } from "../src/game";

function button(page: Page, name: string | RegExp) {
  return page.getByRole("button", { name, exact: typeof name === "string" });
}
async function begin(page: Page, i: number) {
  await page.locator(".paintedRealms button").nth(i).click();
  await page.getByLabel("Campaign size").selectOption("classic");
  await button(page, "Begin campaign").click();
  await button(page, "Skip story").click();
  await expect(
    page.locator(".atlasStage canvas[data-terrain=ready]"),
  ).toBeVisible({ timeout: 10000 });
}
test("Kingdoms saves a company, pending encounter and spoils apart from Adventure", async ({
  page,
}) => {
  test.setTimeout(80000);
  page.setDefaultTimeout(7500);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string | RegExp) => button(page, name).click();
  await page.goto("/");
  await click("Kingdoms");
  await begin(page, 0);
  await click("Castle");
  await page
    .locator(".construction button")
    .filter({ hasText: "Town hall" })
    .click();
  await expect(page.locator(".keepVista")).toContainText("Ready day 3");
  await expect(page.locator(".buildingNow")).toContainText("2 days left");
  await click("Map");
  await expect(page.locator(".siteWork")).toHaveText("2d left");
  await click(/^Gold mine · Middle Vale/);
  await click("Capture Gold mine");
  await click("End turn");
  await expect(page.locator(".warTime")).toContainText("Day 2");
  await expect(page.locator(".workProgress")).toContainText("1 day left");
  await expect(page.getByLabel("Gold 425")).toBeVisible();
  await click("Choose party");
  await click("Select Rowan");
  await click(/Make leader/);
  await click("Save party");
  await click("End turn");
  await expect(page.locator(".warTime")).toContainText("Day 3");
  await expect(page.locator(".workProgress")).toHaveCount(0);
  await click(/^Sawmill · Upper Reach/);
  await click("Capture Sawmill");
  await click("End turn");
  await click(/^Ruins · North Reach/);
  await click("Fight for Ruins");
  await expect(page.locator(".arena")).toBeVisible();
  await page.reload();
  await click("Kingdoms");
  await click("Resume · Day 4");
  await playOut(page);
  await expect(page.locator(".result")).toContainText("Victory");
  await expect(page.locator(".newTreasure")).toBeVisible();
  await page.screenshot({
    path: ".cache/first-treasure.jpg",
    animations: "disabled",
  });
  if (await button(page, "Equip now").count()) {
    await button(page, "Equip now").click();
    await expect(page.locator(".lootActions")).toContainText("Equipped by");
  }
  await click("Return to map");
  await expect(page.locator(".warGoals")).toContainText("1/16");
  await click("Campaigns");
  await begin(page, 1);
  await expect(page.getByLabel("Gold 500")).toBeVisible();
  await click("Campaigns");
  await click("Main menu");
  await expect(button(page, "Continue")).toHaveCount(0);
  await page.reload();
  await click("Kingdoms");
  await click("The King's Road");
  await click("Resume · Day 4");
  await expect(page.locator(".warGoals")).toContainText("1/16");
  await expect(page.locator(".warParty .faces button").first()).toHaveAttribute(
    "title",
    "Rowan",
  );
  await click("Knights");
  await click("Gear");
  await click("Forge");
  await click(/Craft ·/);
  await expect(page.getByRole("dialog", { name: "Forge" })).toContainText(
    "Crafted",
  );
  expect(errors).toEqual([]);
});

test("Kingdoms opens all six realms at phone width, with working map controls", async ({
  page,
}) => {
  test.setTimeout(65000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await button(page, "Kingdoms").click();
  for (const [i, c] of campaign.entries()) {
    await begin(page, i);
    await expect(page.locator(".destination h2")).toHaveText(c.homeland);
    await button(page, "Zoom in").click();
    await button(page, "Find enemy capital").click();
    await expect(page.locator(".destination h2")).toHaveText(c.citadel);
    await expect(button(page, "Siege locked")).toBeDisabled();
    await button(page, "Center company").click();
    await button(page, "End turn").click();
    await expect(page.locator(".warTime")).toContainText("Day 2");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
    await button(page, "Campaigns").click();
  }
  await expect(
    page.locator(".paintedRealms em").filter({ hasText: "Day 2" }),
  ).toHaveCount(campaign.length);
});

test("Kingdoms keeps a victory and unlocks Veteran after a two-part siege", async ({
  page,
}) => {
  test.setTimeout(80000);
  const book = emptyBook();
  const w = startWorld(0);
  const p = w.sides[0];
  p.position = 25;
  p.seen = w.map.map((_, i) => i);
  p.seals = [10, 28];
  p.wins = requiredWins(w);
  for (const v of w.map) if (production[v.kind]) v.owner = 0;
  p.save.xp.fill(2900);
  p.save.gear = p.save.team.flatMap((owner) =>
    [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
      ...makeGear(slot, set, 6, 5, weaponFor(owner)),
      owner,
      plus: 16,
    })),
  );
  book.games[0] = w;
  await seedWorld(page, book);
  const click = (name: string) => button(page, name).click();
  await click("Kingdoms");
  await click("Resume · Day 1");
  await click("Find enemy capital");
  await click("Catapult");
  await click("Begin siege");
  await expect(page.locator(".siegeHud")).toContainText("Catapult");
  await playOut(page);
  await click("Face the defending army");
  await playOut(page);
  await click("End campaign");
  await expect(page.locator(".warEnd")).toContainText("Kingdom won");
  await click("Campaigns");
  await click("Main menu");
  await page.reload();
  await click("Kingdoms");
  await expect(page.locator(".honours")).toContainText("Conqueror");
  await click("Dynasty");
  await expect(
    page.getByRole("dialog", { name: "Dynasty chronicle" }),
  ).toContainText("An empty chair");
  await click("Close dynasty");
  await click("New run");
  await page.getByLabel(/Veteran/).check();
  await click("Raise the banner");
  await button(page, "Skip story").click();
  await expect(page.locator(".warGoals")).toContainText("0/20");
  await expect(page.getByLabel("Gold 500")).toBeVisible();
  await click("Campaigns");
  await click("Dynasty");
  await expect(button(page, "Carry to Briarwatch")).toBeVisible();
  await click("Carry to Briarwatch");
  await expect(page.getByLabel("Dynasty letter")).toHaveValue("chair");
  await page.getByLabel("Dynasty letter").selectOption("");
  await expect(
    page.getByRole("group", { name: "Starting captain" }),
  ).toHaveCount(0);
  await click("Raise the banner");
  await expect(button(page, "Read prologue")).toHaveCount(0);
  await expect(button(page, "Continue")).toBeVisible();
});

async function seedWorld(page: Page, book: ReturnType<typeof emptyBook>) {
  await page.goto("/");
  await expect(button(page, "Kingdoms")).toBeVisible();
  await page.evaluate(async (data) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open("oathbound");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const tx = db.transaction("game", "readwrite");
    tx.objectStore("game").put({ data, revision: 1 }, "kingdoms-v2");
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    db.close();
  }, book);
}

test("Kingdoms hides the chest until arrival, rides the path and preserves the garrison on reload", async ({
  page,
}) => {
  const w = startWorld(0),
    book = emptyBook();
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    const contacts: number[] = [];
    Object.assign(window, { contacts });
    AudioBufferSourceNode.prototype.start = function (
      this: AudioBufferSourceNode,
      ...args: number[]
    ) {
      if (this.buffer && Math.abs(this.buffer.duration - 0.223) < 0.0001)
        contacts.push(this.context.currentTime);
      return Reflect.apply(start, this, args);
    };
  });
  w.sides[0].save.roster.push(4, 5, 6, 7);
  book.games[0] = w;
  const nav = navigation(w, 0);
  const chest = [...nav.board.finds].find((i) => {
    const route = nav.plan(i);
    return route && route.cost > 85 && route.cost < 180 && route.days === 0;
  });
  await page.setViewportSize({ width: 1440, height: 840 });
  await seedWorld(page, book);
  const click = (name: string) => button(page, name).click();
  const resume = async () => {
    await click("Kingdoms");
    await click("Resume · Day 1");
    await expect(page.locator(".country[data-terrain=ready]")).toBeVisible();
  };
  await resume();
  await click("Castle");
  await click("Post guards");
  const choices = page.locator(".guardPicker button");
  for (let i = 0; i < 4; i++) await choices.nth(i).click();
  await click("Swap with marching party");
  await expect(page.locator(".warParty .faces button").first()).toHaveAttribute(
    "title",
    "Finn",
  );
  await click("Map");
  await expect(page.locator(".guardCount")).toHaveText("4");
  await click("Choose party");
  await expect(page.getByRole("dialog")).not.toContainText("Aldric");
  await click("Close party picker");
  const id = "Treasure chest at " + chest;
  await click(id);
  await expect(page.locator(".destination")).toContainText("Ride here to open");
  await expect(page.locator(".destination")).not.toContainText(
    /gold|ore\b|wood|gems/i,
  );
  await expect(page.locator(".ridePath")).toBeVisible();
  await click(id);
  await expect(page.locator("[data-travel=company]")).toBeVisible();
  await expect(page.locator(".treasureReveal")).toContainText(
    /gold|ore|wood|gems/,
  );
  expect(
    await page.evaluate(
      () => (window as Window & { contacts: number[] }).contacts.length,
    ),
  ).toBeGreaterThanOrEqual(1);
  await expect(page.locator(".standardBearer").first()).toHaveAttribute(
    "data-location",
    String(chest),
  );
  await page.reload();
  await resume();
  await expect(button(page, id)).toHaveCount(0);
  await expect(page.locator(".guardCount")).toHaveText("4");
  await click("Castle");
  await expect(button(page, "Swap with marching party")).toHaveCount(0);
  await click("Recall all");
  await expect(page.locator(".garrison")).toContainText("0/4");
});

test("Kingdoms lets posted defenders fight the siege and take the rival's equipped weapons", async ({
  page,
}) => {
  test.setTimeout(80000);
  const w = startWorld(0),
    book = emptyBook(),
    [p, r] = w.sides;
  p.position = 20;
  p.garrison = [4, 5, 6, 7];
  p.save.roster.push(...p.garrison);
  p.save.xp.fill(2900);
  p.save.gear = p.garrison.flatMap((owner) =>
    [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
      ...makeGear(slot, set, 6, 5, weaponFor(owner)),
      owner,
      plus: 16,
    })),
  );
  r.save.gear = r.save.team.map((owner) => ({
    ...makeGear(6, 1, 3, 2, weaponFor(owner)),
    owner,
    plus: 4,
  }));
  w.pending = { attacker: 1, at: 18, type: "gate" };
  book.games[0] = w;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  await playOut(page);
  await expect(page.locator(".result")).toContainText("Garrison defense");
  await expect(page.locator(".capturedLoot")).toContainText("4 items");
  await button(page, "Return to map").click();
  await expect(page.locator(".standardBearer").first()).toHaveAttribute(
    "data-location",
    "20",
  );
  await expect(page.locator(".warTime")).toContainText("Day 2");
});

test("Kingdoms resumes a legacy map, rides over open ground and carries a route through dawn", async ({
  page,
}) => {
  const w = startWorld(0),
    book = emptyBook(),
    p = w.sides[0];
  delete p.scouted;
  p.seen = w.map.map((_, i) => i);
  book.games[0] = w;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  await expect(page.locator(".country[data-terrain=ready]")).toBeVisible();
  const nav = navigation(w, 0),
    b = nav.board;
  const tile = b.ids.findIndex(
    (id, k) =>
      b.surface[k] === "grass" &&
      !b.finds.has(id) &&
      k % 105 === 15 &&
      Math.floor(k / 105) > 33 &&
      Math.floor(k / 105) < 37 &&
      nav.plan(id)?.days === 0,
  );
  expect(tile).toBeGreaterThan(0);
  const rect = (await page.locator(".overland").boundingBox())!;
  const x = rect.x + (((tile % 105) + 0.5) * rect.width) / 105,
    y = rect.y + ((Math.floor(tile / 105) + 0.5) * rect.height) / 65;
  await page.mouse.click(x, y);
  await expect(page.locator(".destination h2")).toHaveText("Open country");
  await page.mouse.click(x, y);
  await expect(page.locator(".standardBearer").first()).toHaveAttribute(
    "data-location",
    String(b.ids[tile]),
  );
  await button(page, "Find enemy capital").click();
  await button(page, "Center company").click();
  await button(page, "Zoom out").click();
  await button(page, "Zoom out").click();
  await button(page, "Zoom out").click();
  await page.locator('.mapPlace[data-site="0"]').click();
  await expect(page.locator(".mapStatus")).toContainText("Arrival · Day 2");
  await button(page, "Ride on").click();
  await expect(button(page, "No moves left")).toBeVisible();
  await page.reload();
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  await button(page, "End turn").click();
  await expect(button(page, "Fight for Ruins")).toBeEnabled();
});

test("Kingdoms builds from a 3D plot, restores its worksite and finishes in place", async ({
  page,
}) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.text().includes("THREE.WebGLRenderer:")) errors.push(msg.text());
  });
  await page.goto("/");
  const click = (name: string) => button(page, name).click();
  await click("Kingdoms");
  await begin(page, 0);
  const canvas = page.locator(".capitalView canvas[data-terrain=ready]");
  const hall = page.locator('[data-plot="0"]');
  await click("Castle");
  await expect(canvas).toBeVisible();
  await click("Plots");
  await expect(page.locator("[data-state=empty][data-plot]")).toHaveCount(9);
  await hall.click();
  await expect(page.locator(".plotInfo")).toContainText("Vacant plot");
  await page.locator(".plotInfo .secondary").click();
  await expect(page.locator(".plotInfo")).toContainText("2 days left");
  await click("End turn");
  await expect(page.locator(".plotInfo")).toContainText("1 day left");
  await page.reload();
  await click("Kingdoms");
  await click("Resume · Day 2");
  await click("Castle");
  await expect(canvas).toBeVisible();
  await expect(hall).toBeVisible();
  await expect(hall).toHaveAttribute("data-state", "building");
  await click("Rotate town");
  await click("Zoom into town");
  await click("Reset town view");
  await click("End turn");
  await expect(hall).toHaveAttribute("data-state", "built");
  await expect(page.locator("[data-state=building]")).toHaveCount(0);
  await click("Plots");
  await expect(page.locator("[data-state=empty][data-plot]")).toHaveCount(8);
  await hall.click();
  await expect(page.locator(".plotInfo")).toContainText("Built");
  await click("Close plot");
  await click("Landscape");
  await expect(canvas).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await click("3D town");
  await expect(canvas).toBeVisible();
  await click("Plots");
  await expect(hall).toBeInViewport();
  await hall.click();
  await expect(page.locator(".plotInfo")).toContainText("Town hall");
  expect(errors).toEqual([]);
});

test("Kingdoms restores a keep upgrade, then upgrades a working hall in place", async ({
  page,
}) => {
  test.setTimeout(80000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.text().includes("THREE.WebGLRenderer:")) errors.push(msg.text());
  });
  const book = emptyBook(),
    w = startWorld(0),
    p = w.sides[0];
  book.games[0] = w;
  p.built = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  p.save.gold = 4000;
  p.wood = p.stone = 60;
  await seedWorld(page, book);
  const click = (name: string) => button(page, name).click();
  const resume = async (day: number) => {
    await click("Kingdoms");
    await click("Resume · Day " + day);
    await click("Castle");
    await expect(
      page.locator(".capitalView canvas[data-terrain=ready]"),
    ).toBeVisible();
  };
  await resume(1);
  const panel = page.locator(".keepProgress");
  await panel.getByRole("button", { name: /Upgrade castle/ }).click();
  await expect(panel).toContainText("Ready day 6");
  await click("End turn");
  await expect(panel).toContainText("4 days left");
  await page.reload();
  await resume(2);
  await expect(panel).toContainText("4 days left");
  for (let i = 0; i < 4; i++) await click("End turn");
  await expect(panel).toContainText("0/9 buildings at tier II");
  await expect(panel.getByRole("button")).toBeDisabled();
  await click("Plots");
  await page.locator('[data-plot="0"]').click();
  const info = page.locator(".plotInfo");
  await expect(info).toContainText("+180 gold");
  await info.getByRole("button", { name: /Upgrade/ }).click();
  await expect(info).toContainText("Upgrading");
  await expect(page.locator(".dailyIncome")).toContainText("+145 gold");
  await click("End turn");
  await click("End turn");
  await expect(info).toContainText("Built · Tier II");
  await expect(panel).toContainText("1/9 buildings at tier II");
  await expect(page.locator(".dailyIncome")).toContainText("+235 gold");
  expect(errors).toEqual([]);
});

test("Kingdoms keeps a visible horse through a WebGL interruption and resumes animating", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const proto = HTMLCanvasElement.prototype;
    const original = proto.getContext;
    // Capture the offscreen renderer without exposing test hooks in the game.
    Object.defineProperty(proto, "getContext", {
      configurable: true,
      value: function (this: HTMLCanvasElement, ...args: unknown[]) {
        const result = Reflect.apply(original, this, args);
        // The mount uses an offscreen context separate from the terrain.
        if (args[0] === "webgl2" && result && !this.isConnected)
          Object.assign(window, { mapGL: result });
        return result;
      },
    });
  });
  await page.goto("/");
  await button(page, "Kingdoms").click();
  await begin(page, 0);
  const rider = page.locator(".standardBearer").first();
  const canvas = rider.locator("canvas");
  await expect(canvas).toBeVisible();
  const snapshot = () =>
    canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL());
  await page.evaluate(() => {
    const gl = (window as Window & { mapGL: WebGL2RenderingContext }).mapGL;
    const ext = gl.getExtension("WEBGL_lose_context")!;
    Object.assign(window, { resumeRider: () => ext.restoreContext() });
    return new Promise<void>((resolve) => {
      gl.canvas.addEventListener("webglcontextlost", () => resolve(), {
        once: true,
      });
      ext.loseContext();
    });
  });
  const frozen = await snapshot();
  const pixels = await canvas.evaluate((el: HTMLCanvasElement) => {
    const data = el
      .getContext("2d")!
      .getImageData(0, 0, el.width, el.height).data;
    let count = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 128) count++;
    return count;
  });
  expect(pixels).toBeGreaterThan(800);
  expect(pixels).toBeLessThan((300 * 300) / 2);
  await page.waitForTimeout(250);
  expect(await snapshot()).toBe(frozen);
  await page.evaluate(() =>
    (window as Window & { resumeRider: () => void }).resumeRider(),
  );
  await expect.poll(async () => (await snapshot()) !== frozen).toBe(true);
  expect(errors).toEqual([]);
});
test("Kingdoms shows a company flag when WebGL is unavailable from the start", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const proto = HTMLCanvasElement.prototype,
      original = proto.getContext;
    Object.defineProperty(proto, "getContext", {
      configurable: true,
      value: function (this: HTMLCanvasElement, ...args: unknown[]) {
        if (args[0] === "webgl2") {
          document.documentElement.dataset.blocked = "true";
          return null;
        }
        return Reflect.apply(original, this, args);
      },
    });
  });
  await page.goto("/");
  await button(page, "Kingdoms").click();
  await begin(page, 0);
  await expect(page.locator("html")).toHaveAttribute("data-blocked", "true");
  const rider = page.locator(".standardBearer").first();
  await expect(rider.locator(".footStandard")).toBeVisible();
  await expect(rider.locator("canvas")).toBeHidden();
});

test("Kingdoms fields three armies, rides with one and keeps the others on the map after reload", async ({
  page,
}) => {
  const w = startWorld(0),
    p = w.sides[0],
    book = emptyBook();
  p.castleTier = 3;
  p.save.roster.push(4, 5, 6, 7, 8, 9, 10, 11);
  book.games[0] = w;
  const nav = navigation(w, 0),
    chest = [...nav.board.finds].find((i) => {
      const route = nav.plan(i);
      return route && route.cost > 85 && route.cost < 180 && !route.days;
    });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1440, height: 840 });
  await seedWorld(page, book);
  const click = (name: string | RegExp) => button(page, name).click();
  const resume = async () => {
    await click("Kingdoms");
    await click("Resume · Day 1");
    await expect(page.locator(".country[data-terrain=ready]")).toBeVisible();
  };
  await resume();
  await click("Manage armies");
  for (const name of ["Finn", "Osric", "Imani"]) await click("Assign " + name);
  await click("Raise army");
  await expect(button(page, /Lead army 2/)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await click("Treasure chest at " + chest);
  await click("Treasure chest at " + chest);
  await expect(page.locator(".standardBearer").first()).toHaveAttribute(
    "data-location",
    String(chest),
  );
  await click(/Select army 1/);
  await expect(button(page, /Lead army 1/)).toContainText("250 MP");
  await expect(button(page, /Lead army 2/)).not.toContainText("250 MP");
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Manage armies");
  await expect(button(page, "Assign Finn")).toHaveCount(0);
  await click("Assign Seraph");
  await click("Raise army");
  await expect(button(page, /Lead army 3/)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.reload();
  await resume();
  await expect(page.locator(".armyTabs button")).toHaveCount(3);
  await expect(page.locator(".stationed")).toHaveCount(2);
  await click(/Lead army 2/);
  await expect(page.locator(".standardBearer").first()).toHaveAttribute(
    "data-location",
    String(chest),
  );
  await click("Choose party");
  await expect(page.getByRole("dialog")).not.toContainText("Seraph");
  await click("Close party picker");
  await click("Castle");
  await click("Post guards");
  await expect(page.locator(".guardPicker")).not.toContainText(
    /Finn|Aldric|Seraph/,
  );
  await click("End turn");
  for (const i of [1, 2, 3])
    await expect(button(page, new RegExp("Lead army " + i))).toContainText(
      "250 MP",
    );
  expect(errors).toEqual([]);
});

test("Kingdoms saves a forest ambush, a fortified estate and caravan scouting", async ({
  page,
}) => {
  const w = startWorld(0),
    p = w.sides[0],
    book = emptyBook();
  const nav = navigation(w, 0),
    b = nav.board;
  const { woodland } = await import("../src/kingdom/warfare");
  const at = b.ids.find(
    (id) =>
      woodland(w, id) &&
      nav.plan(id)?.days === 0 &&
      nav.plan(id)!.steps.length > 2,
  )!;
  p.position = at;
  w.map[19].owner = 0;
  const where = b.ids[b.exits[b.at(at)][0].cell];
  w.convoys = [{ side: 1, source: 25, position: where, road: [26] }];
  book.games[0] = w;
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1440, height: 840 });
  await seedWorld(page, book);
  const click = (name: string) => button(page, name).click();
  const resume = async () => {
    await click("Kingdoms");
    await click("Resume · Day 1");
    await expect(page.locator(".country[data-terrain=ready]")).toBeVisible();
  };
  await resume();
  await click("Set ambush");
  await expect(page.locator(".inCover")).toBeVisible();
  await page.locator('.mapPlace[data-site="19"]').focus();
  await page.locator('.mapPlace[data-site="19"]').press("Enter");
  await click("Fortify estate");
  await expect(page.locator(".estateShield")).toHaveCount(1);
  await page.reload();
  await resume();
  await expect(page.locator(".inCover")).toBeVisible();
  await expect(page.locator(".estateShield")).toHaveCount(1);
  await button(page, "Rival caravan").press("Enter");
  await expect(page.locator(".fieldOrders")).toContainText("220 gold");
  await expect(page.locator(".turnDock")).toContainText("0 MP");
  await click("Center company");
  await click("Leave cover");
  await expect(page.locator(".inCover")).toHaveCount(0);
  await click("End turn");
  await expect(page.locator(".warTime")).toContainText("Day 2");
  expect(errors).toEqual([]);
});

test("Kingdoms fights the caravan escort with a nearby commander and captures the shipment", async ({
  page,
}) => {
  test.setTimeout(60000);
  const w = startWorld(0),
    [p, r] = w.sides,
    book = emptyBook(),
    nav = navigation(w, 0),
    b = nav.board;
  const id = b.ids.find(
    (id) =>
      id >= 45 &&
      nav.plan(id)?.steps.length === 3 &&
      nav.plan(id)?.days === 0 &&
      !b.finds.has(id),
  )!;
  const path = nav.plan(id)!.steps;
  r.position =
    b.ids[b.exits[b.at(id)].find((e) => !path.includes(b.ids[e.cell]))!.cell];
  w.convoys = [{ side: 1, source: 25, position: id, road: [26] }];
  p.castleTier = 2;
  p.save.roster.push(4);
  p.save.xp.fill(2900);
  p.companies = [{ id: 1, position: p.position, team: [4], moves: 2 }];
  book.games[0] = w;
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  const cart = button(page, "Rival caravan");
  await cart.press("Enter");
  await expect(page.locator(".fieldOrders")).toContainText("Escorted by");
  await expect(page.locator(".fieldOrders")).toContainText("Finn");
  await cart.press("Enter");
  await playOut(page);
  await expect(page.locator(".result")).toContainText("Caravan defense");
  await button(page, "Return to map").click();
  await expect(cart).toHaveCount(0);
  await expect(page.locator(".warResources")).toContainText("940");
  expect(errors).toEqual([]);
});

test("Kingdoms chooses a banner, uses the market and keeps its research and policies on reload", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const click = (name: string | RegExp) => button(page, name).first().click();
  await click("Kingdoms");
  await click("Customize");
  await click("Elementals");
  const dialog = page.getByRole("dialog");
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await click("Raise the banner");
  await button(page, "Skip story").click();
  await click("Realm");
  await click(/Call a storm/);
  await expect(page.locator(".civicPair")).toContainText("0/30 mana");
  await click("Tribute");
  await click(/Buy · 75/);
  await expect(page.locator(".guildMarket")).toContainText("9 wood");
  await page.setViewportSize({ width: 1440, height: 840 });
  for (let i = 0; i < 5; i++) await click("End turn");
  await click(/Granaries/);
  await expect(page.locator(".studies")).toContainText("Learned");
  await page.reload();
  await click("Kingdoms");
  await click("Resume · Day 6");
  await click("Realm");
  await expect(page.locator(".houseBanner")).toContainText("Elementals");
  await expect(button(page, "Tribute")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".studies")).toContainText("Learned");
  expect(errors).toEqual([]);
});

test("Kingdoms restores a tier II charter and renders the ruling faction", async ({
  page,
}) => {
  const book = emptyBook(),
    w = startWorld(0),
    p = w.sides[0];
  p.built = [0];
  p.castleTier = 2;
  p.upgrades = { 0: 2 };
  book.games[0] = w;
  await seedWorld(page, book);
  for (let i = 0; i < 2; i++) {
    await button(page, "Kingdoms").click();
    await button(page, "Resume · Day 1").click();
    await button(page, "Castle").click();
    await expect(
      page.locator(".capitalView canvas[data-house=human][data-terrain=ready]"),
    ).toBeVisible();
    const mint = page.getByRole("button", { name: /Royal mint/ });
    if (!i) {
      await mint.click();
      await expect(mint).toBeDisabled();
      await page.reload();
    } else {
      await expect(mint).toBeDisabled();
      await expect(page.getByText("Jewellers")).toHaveCount(0);
    }
  }
});

test("Kingdoms saves the commander’s path, order and artifact on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const book = emptyBook(),
    w = startWorld(0),
    p = w.sides[0];
  p.save.xp.fill(1400);
  p.legacy = { careers: {}, together: { "0-1": 7 }, artifacts: { 0: null } };
  book.games[0] = w;
  await seedWorld(page, book);
  for (let i = 0; i < 2; i++) {
    for (const label of ["Kingdoms", "Resume · Day 1", "Knights", "Legacy"])
      await button(page, label).click();
    if (i === 0) {
      for (const label of [
        /Vanguard/,
        /Duelist/,
        /^Executioner/,
        /Mirror of Ash/,
        "Forced march",
      ])
        await button(page, label).click();
      await expect(button(page, "Forced march")).toBeDisabled();
      await page.reload();
    } else {
      await expect(button(page, /Mirror of Ash/)).toContainText("Remove");
      await expect(button(page, /^Executioner/)).toBeDisabled();
      await expect(button(page, "Forced march")).toBeDisabled();
      await expect(page.locator(".career")).toContainText("7 wins");
      expect(
        await page
          .locator(".royalTabs")
          .evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBe(0);
    }
  }
});

test("Kingdoms restores a chart and locates a roaming boss", async ({
  page,
}) => {
  const w = startWorld(0),
    book = emptyBook();
  book.games[0] = w;
  w.day = 8;
  w.portents = { week: 2, index: 2, boss: { id: 16, at: 1 } };
  w.sides[0].seen.push(1);
  await seedWorld(page, book);
  for (let i = 0; i < 2; i++) {
    for (const label of ["Kingdoms", "Resume · Day 8", "Chronicle"])
      await button(page, label).click();
    if (i === 0) {
      await button(page, /Pledge 5/)
        .first()
        .click();
      await button(page, "Fulfill pledge").click();
      await button(page, /Ally ·/).click();
      await expect(
        page.getByLabel("Treasure map", { exact: true }),
      ).toBeVisible();
      await page.reload();
    } else {
      await button(page, /Find .* on the map/).click();
      await expect(page.locator(".questMark")).toBeInViewport();
      await button(page, "Chronicle").click();
      await button(page, /Hunt /).first().click();
      await expect(page.locator(".huntMark")).toBeInViewport();
      await expect(page.locator(".destination")).toContainText("Solar seal");
    }
  }
});

test("Kingdoms restores seeded terrain and an underground expedition", async ({
  page,
}) => {
  await page.goto("/");
  await button(page, "Kingdoms").click();
  await button(page, "Customize").first().click();
  await page.getByLabel("Map seed").fill("Hearth");
  await button(page, "Raise the banner").click();
  await button(page, "Skip story").click();
  await button(page, "Enter Underkeep").click();
  await page.locator("[data-node='6']").click();
  await button(page, /Explore · 35/).click();
  await page.reload();
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  await expect(page.locator(".belowHeading")).toContainText("215 MP");
  await expect(page.locator("[data-node='6']")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button(page, "Return to entrance").click();
  await expect(
    page.locator(".atlasStage canvas[data-terrain=ready]"),
  ).toBeVisible();
  await button(page, "Chronicle").click();
  await expect(page.locator(".journal code").first()).toHaveText("Hearth");
});

test("Kingdoms restores eight rulers, alliances, truces and declarations", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await button(page, "Kingdoms").click();
  await button(page, "Customize").first().click();
  await page.getByLabel("Kingdoms on the map").selectOption("8");
  await button(page, "Raise the banner").click();
  await button(page, "Skip story").click();
  await button(page, /Diplomacy · 8/).click();
  const rulers = page.locator(".embassies article");
  await expect(rulers).toHaveCount(7);
  await rulers.nth(1).getByRole("button", { name: /Ally/ }).click();
  await rulers.nth(2).getByRole("button", { name: "Declare war" }).click();
  await rulers.nth(0).getByRole("button", { name: /Truce/ }).click();
  await expect(rulers.nth(0)).toContainText("7 days left");
  await page.reload();
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  await button(page, /Diplomacy · 8/).click();
  await expect(rulers.nth(1).locator("strong")).toHaveText("Alliance");
  await expect(rulers.nth(2).locator("strong")).toHaveText("War");
  await rulers.nth(2).locator(".findCourt").click();
  await expect(
    page.locator(".courtMark").filter({ hasText: "The Ashen Bell" }).first(),
  ).toBeInViewport();
  await expect(page.locator(".destination")).toContainText("The Ashen Bell");
  await button(page, "End turn").click();
  await expect(page.locator(".warTime")).toContainText("Day 2");
  expect(errors).toEqual([]);
});

test("Kingdoms can besiege a third ruler and keep fighting the story rival", async ({
  page,
}) => {
  test.setTimeout(80000);
  const w = startWorld(0, false, false, "human", "OATH", 4),
    p = w.sides[0],
    book = emptyBook();
  const seat = w.sides[2].court!.seat;
  p.position = w.map[seat].links[0];
  p.moves = 12;
  p.seen = w.map.map((_, i) => i);
  p.save.xp.fill(2900);
  book.games[0] = w;
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await seedWorld(page, book);
  for (const name of ["Kingdoms", "Resume · Day 1", /Diplomacy · 4/])
    await button(page, name).click();
  const court = page.locator(".embassies article").nth(1);
  await court.getByRole("button", { name: "Declare war" }).click();
  await court.locator(".findCourt").click();
  await button(page, "Catapult").click();
  await page.locator(".destination .royalAction").click();
  await expect(page.locator(".siegeHud")).toContainText("Catapult");
  await playOut(page);
  await button(page, "Return to map").click();
  await button(page, /Diplomacy · 4/).click();
  await expect(court).toContainText("Fallen");
  await expect(page.locator(".embassies article").first()).toContainText(
    "Highcastle",
  );
  expect(errors).toEqual([]);
});

test("Kingdoms saves a formation, scouts a Classic siege and keeps the hex move in portraits", async ({
  page,
}) => {
  test.setTimeout(80000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const book = emptyBook(),
    w = startWorld(0),
    p = w.sides[0];
  p.position = 25;
  p.seen = w.map.map((_, i) => i);
  p.seals = [10, 28];
  p.wins = requiredWins(w);
  for (const v of w.map) if (production[v.kind]) v.owner = 0;
  p.save.xp.fill(1000);
  book.games[0] = w;
  await seedWorld(page, book);
  const click = (name: string | RegExp) => button(page, name).first().click();
  await click("Kingdoms");
  await click("Resume · Day 1");
  await click("Map animation");
  await click("Find enemy capital");
  await click("Formation");
  await click("Flanks");
  await click("Save formation");
  await page.getByRole("switch", { name: "Auto battle" }).click();
  await page.reload();
  await click("Kingdoms");
  await click("Resume · Day 1");
  await expect(button(page, "Map animation")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await click("Find enemy capital");
  await click("Formation");
  await expect(button(page, /Front center · Empty/)).toBeVisible();
  await click("Close formation");
  const plan = page.getByRole("dialog", { name: "Battle plan" });
  await click(/Battle plan · Ram/);
  await expect(plan.getByRole("button", { name: /C3 · Open/ })).toBeVisible();
  await plan.getByRole("button", { name: /Rowan/ }).click();
  await expect(plan.locator("[data-reachable]").first()).toBeVisible();
  await page.screenshot({
    path: ".cache/classic-siege.jpg",
    animations: "disabled",
  });
  await plan.getByRole("button", { name: /C3 · Open/ }).click();
  await plan.getByRole("button", { name: /Catapult/ }).click();
  await click("Save battle plan");
  await expect(page.locator(".inspectPlan")).toContainText("Catapult");
  await click("Begin siege");
  const arena = page.locator(".arena.inVault");
  await expect(arena.locator(".crewOrder")).toContainText("Catapult", {
    timeout: 30000,
  });
  const move = arena.getByRole("button", { name: "Move", exact: true });
  if ((await move.getAttribute("aria-pressed")) !== "true") await move.click();
  await arena
    .getByRole("button", { name: /Move to / })
    .first()
    .click();
  await expect(
    arena.getByRole("button", { name: "Moved", exact: true }),
  ).toBeVisible();
  await click("Portraits");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    arena.getByRole("button", { name: "Moved", exact: true }),
  ).toBeVisible();
  await arena.locator(".crewOrder").click();
  await expect(arena.locator(".crewOrder")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("Kingdoms recovers queued orders after reload and respects a newer writer", async ({
  page,
}) => {
  const w = startWorld(0),
    book = emptyBook();
  book.games[0] = w;
  await seedWorld(page, book);
  const interrupt = async (base: number, day: number) => {
    w.day = day;
    await page.evaluate(
      ({ data, base }) => {
        sessionStorage.setItem(
          "oathbound.kingdoms.v2.pending",
          JSON.stringify({
            base,
            record: { writer: "interrupted", revision: base + 3, data },
          }),
        );
      },
      { data: book, base },
    );
    await page.reload();
    await button(page, "Kingdoms").click();
  };
  await interrupt(1, 7);
  await expect(button(page, "Resume · Day 7")).toBeVisible();
  await button(page, "Resume · Day 7").click();
  await button(page, "Formation").click();
  await button(page, "Save formation").click();
  await expect
    .poll(() =>
      page.evaluate(() =>
        sessionStorage.getItem("oathbound.kingdoms.v2.pending"),
      ),
    )
    .toBeNull();
  await interrupt(4, 9);
  await expect(button(page, "Resume · Day 7")).toBeVisible();
});

test("Kingdoms begins directly, resumes the last realm and archives a displaced war", async ({
  page,
}) => {
  await page.goto("/");
  await button(page, "Begin the King’s Road").click();
  await button(page, "Skip story").click();
  await button(page, "End turn").click();
  await expect(page.locator(".warTime")).toContainText("Day 2");
  await page.reload();
  await button(page, /Continue · The King's Road · Day 2/).click();
  await expect(page.locator(".warTime")).toContainText("Day 2");
  await button(page, "Campaigns").click();
  await button(page, "New run").click();
  await button(page, "Raise the banner").click();
  await button(page, "Cancel").click();
  await expect(button(page, "Resume · Day 2")).toBeVisible();
  await button(page, "New run").click();
  await button(page, "Raise the banner").click();
  await button(page, "Archive and continue").click();
  await button(page, "Skip story").click();
  await expect(page.locator(".warTime")).toContainText("Day 1");
  await button(page, "Campaigns").click();
  await button(page, "Archives").click();
  await page.getByRole("dialog").getByRole("button", { name: /Day 2/ }).click();
  await button(page, "Archive and continue").click();
  await expect(page.locator(".warTime")).toContainText("Day 2");
});

test("Kingdoms tells the prologue once and replays it in the Chronicle", async ({
  page,
}) => {
  await page.goto("/");
  await button(page, "Begin the King’s Road").click();
  const story = page.getByRole("dialog", { name: "Campaign story" });
  await expect(story).toContainText("king’s second seal");
  await page.evaluate(async () => {
    const image = new Image();
    image.src = "/atlas/chronicles.png";
    await image.decode();
  });
  await page.screenshot({
    path: ".cache/prologue.jpg",
    animations: "disabled",
  });
  await button(page, "Continue").click();
  await expect(story).toContainText("Ask the river towns");
  await button(page, "Take command").click();
  await page.reload();
  await button(page, /Continue · The King's Road/).click();
  await expect(story).toHaveCount(0);
  await button(page, "Chronicle").click();
  await button(page, "The king’s second seal").click();
  await expect(story).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: ".cache/phoneprologue.jpg",
    animations: "disabled",
  });
  await page.keyboard.press("Escape");
  await expect(story).toHaveCount(0);
});

test("Kingdoms tavern signs a recruit and retains the contract on reload", async ({
  page,
}) => {
  await page.goto("/");
  await button(page, "Begin the King’s Road").click();
  await button(page, "Skip story").click();
  await button(page, "Tavern").click();
  const inn = page.getByRole("dialog", { name: "The Crossed Stags" });
  await expect(inn.locator("article")).toHaveCount(3);
  await inn.getByRole("button", { name: "Skills" }).first().click();
  await expect(inn.locator(".innSkills p").first()).toBeVisible();
  await inn.getByRole("button", { name: "Skills" }).first().click();
  await page.evaluate(async () => {
    for (const path of ["/atlas/stags.png", "/knights.webp"]) {
      const el = new Image();
      el.src = path;
      await el.decode();
    }
  });
  await page.screenshot({ path: ".cache/inn.jpg", animations: "disabled" });
  await inn.getByRole("button", { name: /^Pin / }).first().click();
  await inn.getByRole("button", { name: "Epic rescue" }).click();
  await expect(inn.locator("article")).toHaveCount(3);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: ".cache/inn-phone.jpg",
    animations: "disabled",
  });
  await inn.getByRole("button", { name: "Hire knights" }).click();
  await inn
    .getByRole("button", { name: /^\d+ gold/ })
    .first()
    .click();
  await expect(inn.locator(".signed")).toContainText("joined your company");
  await page.reload();
  await button(page, /Continue · The King's Road/).click();
  await button(page, "Tavern").click();
  await expect(inn.getByRole("button", { name: "Recruited" })).toHaveCount(1);
});

test("Kingdoms Ironhold valley, keep and blacksmith at travel and phone sizes", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto("/");
  await button(page, "Kingdoms").click();
  await begin(page, 0);
  const save = async (name: string) => {
    await page.screenshot({
      path: ".cache/ironhold-" + name + ".jpg",
      animations: "disabled",
    });
  };
  for (const [name, width, height] of [
    ["wide", 1440, 900],
    ["touch", 390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    await button(page, "Map").click();
    await expect(
      page.locator(".atlasStage canvas[data-terrain=ready]"),
    ).toBeVisible();
    await save(name + "-map");
    await button(page, "Castle").click();
    await expect(
      page.locator(".capitalView canvas[data-terrain=ready]"),
    ).toBeVisible();
    await save(name + "-keep");
    await button(page, "Plots").click();
    await page.locator('[data-plot="3"]').click();
    await expect(page.locator(".plotInfo")).toContainText("Blacksmith");
    await save(name + "-smith");
    await button(page, "Close plot").click();
    await button(page, "Building plans").click();
    await save(name + "-build");
  }
});

test("Kingdoms restores a veteran promotion on the same knight", async ({
  page,
}) => {
  const w = startWorld(0),
    book = emptyBook();
  w.sides[0].save.service = { 0: { wins: 2 } };
  book.games[0] = w;
  await seedWorld(page, book);
  for (let i = 0; i < 2; i++) {
    for (const label of ["Kingdoms", "Resume · Day 1", "Knights", "Legacy"])
      await button(page, label).click();
    const option = button(page, /Avenger/);
    if (!i) await option.click();
    await expect(option).toHaveAttribute("aria-pressed", "true");
    if (!i) await page.reload();
  }
});

test("Kingdoms Grand reveals districts and retains its scale after reload", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await button(page, "Kingdoms").click();
  await button(page, "Customize").first().click();
  await page.getByLabel("Map size").selectOption("grand");
  await page.getByLabel("Map seed").fill("Highroad");
  await button(page, "Raise the banner").click();
  await button(page, "Skip story").click();
  const terrain = page.locator(".country[data-terrain=ready]");
  await expect(terrain).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".districtTitle")).toHaveText("Ironhold Vale");
  await expect(page.locator(".overland")).toHaveCSS("width", "7980px");
  await page.screenshot({ path: ".cache/grand.jpg" });
  await page.getByRole("button", { name: /War council/ }).click();
  const council = page.getByRole("dialog", { name: "War council" });
  await expect(council.locator("article")).toHaveCount(5);
  await expect(council.getByText("Call the council · 0/3")).toBeDisabled();
  await page.screenshot({ path: ".cache/council.jpg" });
  await button(page, "Close council").click();
  const mini = page.getByLabel("Minimap", { exact: true });
  await mini.click({ position: { x: 12, y: 8 } });
  await expect(page.locator(".districtTitle")).toHaveText("Abbey Uplands");
  await page.reload();
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  await expect(terrain).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".overland")).toHaveCSS("height", "3770px");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".districtTitle")).toBeInViewport();
  await expect(page.locator(".almanac")).toHaveCSS("top", "76px");
  const weather = (await page.locator(".almanac").boundingBox())!;
  const meter = (await page.locator(".rideMeter").boundingBox())!;
  expect(weather.y).toBeGreaterThan(meter.y + meter.height);
  await page.screenshot({ path: ".cache/grand-touch.jpg" });
  expect(errors).toEqual([]);
});

test("Grand council can free a town without a delegate and remembers its independence", async ({
  page,
}) => {
  const w = charterWar(1),
    book = emptyBook();
  const town = w.map[w.road!.seats[1]].name;
  const target = w.road!.seats[3];
  w.map[target].owner = null;
  w.sides[1].save.roster.push(21, 22, 23, 24);
  w.sides[1].companies = [
    { id: 1, position: 11, moves: 2, team: [21, 22] },
    { id: 2, position: 12, moves: 2, team: [23, 24] },
  ];
  book.games[0] = w;
  await page.setViewportSize({ width: 1366, height: 840 });
  await seedWorld(page, book);
  const resume = async () => {
    await button(page, "Kingdoms").click();
    await button(page, "Resume · Day 1").click();
    await expect(page.locator(".country[data-terrain=ready]")).toBeVisible({
      timeout: 15000,
    });
  };
  await resume();
  await button(page, /Stop Darius/).click();
  const dialog = page.getByRole("dialog", { name: "War council" });
  await expect(
    dialog.getByRole("group", { name: "Free town charter" }),
  ).toBeVisible();
  await page.screenshot({
    path: ".cache/charter-offer.jpg",
    animations: "disabled",
  });
  await button(page, "Free " + town + " · 800 gold").click();
  await expect(dialog.locator(".freeTown")).toContainText(town);
  await expect(dialog.locator(".freeTown")).toContainText("refuses Darius");
  await expect(dialog.locator(".royalBallot")).toContainText("Darius · 2");
  await button(page, "Close council").click();
  await page.reload();
  await resume();
  await page.setViewportSize({ width: 390, height: 844 });
  await button(page, /War council/).click();
  await expect(dialog.locator(".freeTown")).toContainText(town);
  await expect(dialog.locator(".freeTown")).toContainText("Company III");
  await expect(
    dialog
      .locator(".freeTown")
      .getByRole("button", { name: w.map[target].name }),
  ).toBeVisible();
  expect(
    await dialog.evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(1);
  await page.screenshot({
    path: ".cache/charter-mobile.jpg",
    animations: "disabled",
  });
});
test("Grand council offers a fort for each exposed vote", async ({ page }) => {
  const w = charterWar(0),
    book = emptyBook();
  book.games[0] = w;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  await button(page, /Defend the crown/).click();
  const protection = page.getByRole("group", { name: "Protect council towns" });
  await expect(protection.getByRole("button")).toHaveCount(2);
  await button(page, "Fortify " + w.map[w.road!.seats[0]].name).click();
  await expect(protection.getByRole("button")).toHaveCount(1);
  await protection.getByRole("button").click();
  await expect(protection).toHaveCount(0);
});

test("Kingdoms downloads a named turn and imports an independent branch", async ({
  page,
}) => {
  await page.goto("/");
  await button(page, "Kingdoms").click();
  await begin(page, 0);
  await button(page, "Campaigns").click();
  await button(page, "Archives").click();
  await page.getByLabel("Bookmark name").fill("Before the siege");
  await button(page, "Bookmark turn").click();
  const saved = page.waitForEvent("download");
  await button(page, "Export snapshot 1").click();
  const downloaded = await saved;
  expect(await downloaded.failure()).toBeNull();
  const path = await downloaded.path();
  await expect
    .poll(
      async () => (await readFile(path).catch(() => Buffer.alloc(0))).length,
    )
    .toBeGreaterThan(1000);
  const file = {
    name: downloaded.suggestedFilename(),
    mimeType: "application/json",
    buffer: await readFile(path),
  };
  expect(file.buffer.length).toBeGreaterThan(1000);
  expect((await readBookmark(file.buffer.toString())).world.day).toBe(1);
  await page.reload();
  await button(page, "Kingdoms").click();
  await button(page, "Archives").click();
  const input = page.getByLabel("Import snapshot");
  await input.setInputFiles({
    name: "broken.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(page.getByRole("status")).toContainText("Import failed");
  await input.setInputFiles(file);
  await expect(page.locator(".archivedTurn")).toHaveCount(2);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: ".cache/archives.jpg",
    animations: "disabled",
  });
  await page.locator(".archivedTurn").first().locator(".secondary").click();
  await button(page, "Archive and continue").click();
  await expect(page.locator(".warTime")).toContainText("Day 1");
  await expect(page.getByLabel("Campaign story")).toHaveCount(0);
});

test("Kingdoms Ironhold opens and resolves the payroll road, and preserves the choice", async ({
  page,
}) => {
  await page.goto("/");
  await button(page, "Kingdoms").click();
  await button(page, "Customize").click();
  await page.getByLabel("Map size").selectOption("grand");
  await page.getByLabel("Map seed").fill("Highroad");
  await button(page, "Raise the banner").click();
  await button(page, "Skip story").click();
  await expect(page.locator(".country[data-terrain=ready]")).toBeVisible();
  await expect(page.locator(".roadStories button")).toHaveCount(3);
  await page.screenshot({
    path: ".cache/three-roads.jpg",
    animations: "disabled",
  });
  await page
    .locator(".roadStories")
    .getByRole("button", { name: /The gold train/ })
    .click();
  await button(page, "Capture Gold mine").click();
  await button(page, /Break the seal/).click();
  await expect(page.locator(".warNews")).toContainText("520 gold");
  await page.reload();
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  await expect(button(page, /Break the seal/)).toHaveCount(0);
  await button(page, "Chronicle").click();
  await expect(page.locator(".roadStories")).toContainText("520 gold taken");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: ".cache/three-roads-phone.jpg",
    animations: "disabled",
  });
  await page
    .locator(".roadStories")
    .getByRole("button", { name: /The abbey prisoners/ })
    .click();
  await button(page, /Trail the escort/).click();
  await expect(page.locator(".roadDecision")).toContainText(
    "The paymaster’s camp",
  );
});

test("Kingdoms commissions a village reserve and locates a cut supply road", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "Highroad", 2, true),
    book = emptyBook();
  const village = w.road!.supply[0][0],
    mine = w.opening!.payroll;
  w.map[village].owner = 0;
  w.map[mine].owner = 0;
  w.sides[1].position = mine;
  w.sides[0].seen.push(village);
  w.sides[0].save.roster.push(4);
  w.sides[0].save.gold = 320;
  book.games[0] = w;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  await button(page, "Muster").click();
  await page.locator(".armyCouncil .guardPicker button").first().click();
  await button(page, "Commission · 320 gold").click();
  await expect(page.locator(".companyBar")).toContainText("2/2");
  await button(page, "Chronicle").click();
  await page
    .locator(".supplyReport button")
    .filter({ hasText: w.map[mine].name })
    .click();
  await expect(page.locator(".lostSupply")).toContainText("30 gold daily");
});

test("Kingdoms restores a defeated captain's offer and pays the ransom once", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "Highroad", 2, true),
    book = emptyBook();
  w.parley = { id: 7, shaken: false, until: 3 };
  book.games[0] = w;
  await seedWorld(page, book);
  const resume = async () => {
    await button(page, "Kingdoms").click();
    await button(page, "Resume · Day 1").click();
  };
  await resume();
  await expect(page.locator(".captainOffer")).toContainText("Spare");
  await button(page, /Ransom.*450 gold/).click();
  await expect(page.locator(".captainOffer")).toHaveCount(0);
  await page.reload();
  await resume();
  await expect(page.locator(".country[data-terrain=ready]")).toBeVisible();
  await expect(page.locator(".captainOffer")).toHaveCount(0);
  await button(page, "Chronicle").click();
  await expect(page.locator(".journal")).toContainText(
    "450 gold from the rival treasury",
  );
});

test("Kingdoms replays gear hunts from afar at zero MP and persists the shared AP charge", async ({
  page,
}) => {
  test.setTimeout(80000);
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    book = emptyBook();
  const p = w.sides[0],
    s = p.save;
  p.moves = 0;
  p.castleTier = 2;
  p.firstClears = w.map
    .flatMap((v, i) => (v.kind === "D" || v.kind === "F" ? [i] : []))
    .slice(0, 5);
  s.xp.fill(2900);
  s.gear = s.team.flatMap((owner) =>
    [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
      ...makeGear(slot, set, 6, 5, weaponFor(owner)),
      owner,
      plus: 16,
    })),
  );
  book.games[0] = w;
  await seedWorld(page, book);
  const resume = async () => {
    await button(page, "Kingdoms").click();
    await button(page, "Resume · Day 1").click();
  };
  await resume();
  await expect(page.locator(".turnDock")).toContainText("0 MP");
  await button(page, /Gear hunts · 2 of 2/).click();
  const panel = page.getByRole("dialog", { name: "Gear hunts" });
  await expect(panel).toBeVisible();
  await page.screenshot({
    path: ".cache/gear-hunts.jpg",
    animations: "disabled",
  });
  const lair = panel
    .locator("article")
    .filter({ hasText: "Dragon lair" })
    .first();
  await expect(lair).toContainText("Cinder Signet · next victory");
  await lair.getByRole("button", { name: /Battle plan/ }).click();
  const preview = page.getByRole("dialog", { name: "Battle plan" });
  await preview.getByRole("button", { name: "Wave 2" }).click();
  await expect(preview).toContainText("Wyrm gate");
  await preview.getByRole("button", { name: "Boss" }).click();
  await expect(preview).toContainText("Ashwing’s lair");
  await expect(preview.locator("[data-kind=danger]").first()).toBeVisible();
  await expect(preview.locator("[data-dragon]")).toHaveCSS(
    "background-image",
    /ashwing-face/,
  );
  await page.evaluate(async () => {
    const image = new Image();
    image.src = "/ashwing-face.webp";
    await image.decode();
  });
  await page.screenshot({
    path: ".cache/plan-replay.jpg",
    animations: "disabled",
  });
  await preview.getByText("Save battle plan").click();
  await expect(panel).toBeVisible();
  await expect(panel.locator("header")).toContainText("2 / 2 AP");
  await lair
    .getByRole("button", { name: "Replay · 1 AP · 0 MP" })
    .first()
    .click();
  await playOut(page);
  await expect(page.locator(".result")).toContainText("Gear hunt");
  await expect(page.locator(".newTreasure")).toHaveCount(2);
  await expect(page.locator(".result")).toContainText("Cinder Signet");
  await button(page, "Return to map").click();
  await expect(page.locator(".turnDock")).toContainText("0 MP");
  await page.reload();
  await resume();
  await expect(button(page, /Gear hunts · 1 of 2/)).toBeVisible();
  await expect(page.locator(".standardBearer").first()).toHaveAttribute(
    "data-location",
    "18",
  );
});

test("Kingdoms anchors both currencies by End turn and announces moving rulers before dawn", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 4, true),
    book = emptyBook();
  book.games[0] = w;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  await expect(page.locator(".country[data-terrain=ready]")).toBeVisible();
  for (const [width, height] of [
    [390, 844],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height });
    const dock = page.locator(".turnDock");
    await expect(dock).toBeInViewport();
    await expect(dock).toContainText("250 MP");
    await expect(dock).toContainText("1 AP");
    await page.screenshot({
      path: ".cache/turn-" + width + ".jpg",
      animations: "disabled",
    });
  }
  await button(page, "End turn").click();
  await expect(page.locator(".turnBanner")).toContainText("Highcastle");
  await expect(page.locator(".endTurn")).toBeDisabled();
  await page.screenshot({ path: ".cache/marching.jpg" });
  await expect(page.locator(".turnBanner")).toContainText(
    w.sides[2].court!.name,
  );
  await expect(page.locator(".warTime")).toContainText("Day 2");
  await expect(page.locator(".turnBanner")).toHaveCount(0);
  await expect(button(page, "End turn")).toBeEnabled();
});

test("Kingdoms dismisses a weekly report, preserves it on reload and locates the named town", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    book = emptyBook();
  w.day = 7;
  w.seenScenes = [0, 1, 2];
  book.games[0] = w;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 7").click();
  await button(page, "End turn").click();
  await expect(page.locator(".courierPost")).toContainText("A broken seal");
  await button(page, "Dismiss dispatch").click();
  await expect(page.locator(".courierPost")).toHaveCount(0);
  await page.reload();
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 8").click();
  await expect(page.locator(".courierPost")).toHaveCount(0);
  await button(page, "Chronicle").click();
  await expect(page.locator(".warLetters")).toContainText("520 gold");
  await page.screenshot({
    path: ".cache/weekly-letter.jpg",
    animations: "disabled",
  });
  await page.locator(".warLetters button").first().click();
  await expect(page.locator(".destination")).toContainText(
    w.map[w.road!.seats[0]].name,
  );
});

test("Kingdoms negotiates the grain blockade, restores the treaty and sends a reserve to Blackwood", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    book = emptyBook();
  book.games[0] = w;
  w.road!.ending = "Surrender";
  w.road!.terms = "unsigned";
  w.winner = 0;
  w.seenScenes = [0, 1, 2];
  book.records[0] = { wins: 1, best: 20 };
  await seedWorld(page, book);
  const click = async (name: string | RegExp) => button(page, name).click();
  await click("Kingdoms");
  await click("Negotiate peace");
  await expect(page.locator(".peaceConference")).toBeVisible();
  await page.screenshot({
    path: ".cache/negotiation.jpg",
    animations: "disabled",
  });
  await click(/Keep Darius as warden/);
  await click("Skip story");
  await expect(page.locator(".warEnd")).toContainText("Two seals");
  await click("Open dynasty chronicle");
  await expect(
    page.getByRole("dialog", { name: "Dynasty chronicle" }),
  ).toContainText("The warden’s seal");
  await click("Close dynasty");
  await page.reload();
  await click("Kingdoms");
  await page.locator(".paintedRealms button").nth(1).click();
  await click("Customize");
  await page.getByLabel("Map size").selectOption("grand");
  await expect(page.getByLabel(/Two seals/)).toBeChecked();
  await click("Raise the banner");
  await click("Skip story");
  await click("Manage armies");
  await expect(
    page.getByRole("button", { name: "Assign Darius" }),
  ).toBeVisible();
});
test("Kingdoms pays for emergency grain in the war council and persists the cost", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    book = emptyBook();
  w.map[w.road!.supply[0][0]].owner = 1;
  book.games[0] = w;
  await seedWorld(page, book);
  const open = async () => {
    await button(page, "Kingdoms").click();
    await button(page, "Resume · Day 1").click();
    await button(page, /War council/).click();
  };
  await open();
  await page.locator(".grainPact button").first().click();
  await expect(page.locator(".grainPact")).toContainText("day 5");
  await page.reload();
  await open();
  await expect(page.locator(".grainPact")).toContainText("day 5");
  await button(page, "Close council").click();
  await expect(page.getByLabel("Gold 50", { exact: true })).toBeVisible();
});

test("Kingdoms forecasts tower volleys and turns captured grain into a siege camp", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    book = emptyBook();
  const village = w.road!.supply[1][0];
  w.map[village].owner = 0;
  w.map.find((v) => v.kind === "O")!.owner = 0;
  w.sides[0].seen.push(village, 26);
  w.sides[0].wood = w.sides[0].stone = 30;
  book.games[0] = w;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  async function forecast() {
    await button(page, /War council/).click();
    await page.locator(".succession h2 button").click();
    await expect(page.locator(".siegeForecast")).toBeVisible();
  }
  await forecast();
  const report = page.locator(".siegeForecast");
  await expect(report).toContainText("Round 3");
  await button(page, "Catapult").click();
  await expect(report).toContainText("Round 5");
  await report.locator("button").first().click();
  await button(page, "Fortify estate").click();
  await expect(
    page.locator('[data-site="' + village + '"] .mapName'),
  ).toHaveText("Siege camp");
  await forecast();
  await expect(report).toContainText("Surgeons");
  await expect(report).toContainText("30%");
  await report.scrollIntoViewIfNeeded();
  await page.screenshot({ path: ".cache/siege-camp.jpg" });
});

test("Kingdoms warns about a stronger visible army before committing movement", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    book = emptyBook();
  const at = w.road!.seats[0];
  w.sides[0].position = w.map[at].links[0];
  w.map[w.sides[0].position].owner = 0;
  w.sides[1].position = at;
  w.sides[1].save.xp.fill(xpAtLevel(w.sides[1].save, 30));
  book.games[0] = w;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  await page.locator('.mapPlace[data-site="' + at + '"]').press("Enter");
  const report = page.getByLabel("Scouting report");
  await expect(report).toContainText("Outmatched");
  await expect(report).toContainText("30");
  await report.scrollIntoViewIfNeeded();
  await page.screenshot({ path: ".cache/scout.jpg" });
});

test("Kingdoms shows all starting effects on the first paint and gives immediate control at 1×", async ({
  page,
}) => {
  const w = startWorld(0, false, false, "elemental", "River", 2, true),
    book = emptyBook();
  w.sides[0].society!.until = 4;
  const at = w.road!.supply[1][0];
  w.map[at].owner = 1;
  w.map[at].fortified = true;
  w.pending = { type: "neutral", attacker: 0, at };
  book.games[0] = w;
  await seedWorld(page, book);
  await page.evaluate(() => {
    localStorage.setItem("oathbound.autoBattle", "off");
    localStorage.setItem("oathbound.battleSpeed", "1");
    const check = new MutationObserver(() => {
      const arena = document.querySelector(".arena");
      if (!arena) return;
      const count = (cls: string) =>
        arena.querySelectorAll(".lineup .effects ." + cls).length;
      if (!arena.hasAttribute("data-initial"))
        arena.setAttribute(
          "data-initial",
          ["haste", "blind", "shield", "guard"].map(count).join(","),
        );
      if (arena.querySelector(".battleLoading")) return;
      if (!arena.hasAttribute("data-ready-at"))
        arena.setAttribute("data-ready-at", String(performance.now()));
      if (!arena.querySelector(".orders")) return;
      arena.setAttribute(
        "data-delay",
        String(performance.now() - Number(arena.getAttribute("data-ready-at"))),
      );
      check.disconnect();
    });
    check.observe(document.body, { childList: true, subtree: true });
  });
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  const arena = page.locator(".arena");
  await expect(arena).toHaveAttribute("data-initial", /^4,4,[4-8],4$/);
  await expect(arena.locator(".orders")).toBeVisible({ timeout: 20000 });
  await expect(arena).toHaveAttribute("data-delay", /^\d/);
  expect(Number(await arena.getAttribute("data-delay"))).toBeLessThan(800);
  await expect(arena.locator(".lineup.enemy .effects .blind")).toHaveCount(4);
  await expect(
    arena.locator(".lineup:not(.enemy) .effects .haste"),
  ).toHaveCount(4);
});

test("Kingdoms war table shows regional orders, dated sightings and navigable supply lines", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    book = emptyBook();
  const p = w.sides[0],
    road = w.road!;
  w.day = 5;
  p.seen = w.map.map((_, i) => i);
  p.scouted = navigation(w, 0).board.points;
  w.sightings = [
    { side: 1, company: 0, captain: 8, at: road.seats[3], day: 3 },
  ];
  for (const id of [
    w.opening!.payroll,
    w.opening!.mill,
    road.supply[0][0],
    road.seats[0],
  ])
    w.map[id].owner = 0;
  p.companies = [
    { id: 1, team: [5, 9, 10, 11], moves: 1, position: road.seats[0] },
  ];
  p.save.roster.push(5, 9, 10, 11);
  book.games[0] = w;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 5").click();
  await button(page, "War table").click();
  const chart = page.getByRole("dialog", { name: "War table" });
  await expect(chart.locator(".chartRegion")).toHaveCount(8);
  await expect(chart.getByText("2d ago")).toBeVisible();
  await expect(chart.locator(".chartIndex")).toContainText("Crossing");
  await page.screenshot({ path: ".cache/war-table.jpg" });
  await chart.getByText("2d ago").click();
  await expect(chart.locator(".chartFocus")).toContainText(
    "Last seen on day 3",
  );
  await button(page, "Supply").click();
  await expect(chart.locator(".chartRoutes polyline").first()).toBeVisible();
  await chart
    .locator(".chartIndex .atlasEntry")
    .filter({ hasText: "Cut off" })
    .first()
    .click();
  await expect(chart.locator(".repairLink")).toBeVisible();
  await page.screenshot({ path: ".cache/war-supply.jpg" });
  await chart.locator(".repairLink").click();
  await expect(chart.locator(".chartFocus h3")).not.toHaveText(
    w.map[road.seats[0]].name,
  );
  await button(page, "Council").click();
  await expect(chart.locator(".chartIndex .atlasEntry")).toHaveCount(9);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: ".cache/war-table-phone.jpg" });
  await expect(button(page, "Close war table")).toBeInViewport();
  await chart.getByRole("button", { name: "Abbey Uplands" }).click();
  await expect(chart.locator(".chartIndex h3").first()).toContainText(
    "Abbey Uplands",
  );
  await chart.getByLabel("Find known sites").fill("Nothing here");
  await expect(chart.locator(".chartIndex")).toContainText("No known sites");
  await button(page, "Clear search and region").click();
  await chart.locator(".chartIndex .atlasEntry").first().click();
  await button(page, "Show on map").click();
  await expect(chart).toHaveCount(0);
  await expect(page.locator(".destination")).toContainText(
    w.map[road.seats[0]].name,
  );
  await page.screenshot({ path: ".cache/table-button.jpg" });
  await page.keyboard.press("m");
  await button(page, /Command /)
    .last()
    .click();
  await expect(chart).toHaveCount(0);
  await expect(page.locator(".rideMeter")).toContainText("125 /");
});
test("Kingdoms war table keeps undiscovered sites and hidden rivals out of the index", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    book = emptyBook();
  const site = w.map.findIndex(
    (v, i) => !w.sides[0].seen.includes(i) && v.kind === "F",
  );
  w.sides[1].position = w.opening!.payroll;
  w.sides[1].ambushes = [0];
  book.games[0] = w;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  await button(page, "War table").click();
  await expect(page.locator(".chartIndex")).toContainText(
    "No recent sightings",
  );
  await page.screenshot({ path: ".cache/war-table-fresh.jpg" });
  await page.getByLabel("Find known sites").fill(w.map[site].name);
  await expect(page.locator(".chartIndex")).toContainText("No known sites");
  await button(page, "Close war table").click();
  await expect(page.locator(".warChart")).toHaveCount(0);
});

test("Kingdoms sponsors a cut-off delegate and can recall the order after reload", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    book = emptyBook();
  const at = w.road!.seats[1];
  w.map[at].owner = 0;
  w.road!.pledges[0] = [at];
  w.sides[0].save.gold = 250;
  for (const v of w.map) if (v.kind === "O") v.owner = 0;
  book.games[0] = w;
  await seedWorld(page, book);
  const open = async () => {
    await button(page, "Kingdoms").click();
    await button(page, "Resume · Day 1").click();
    await button(page, /War council/).click();
  };
  await open();
  const order = page.locator(".orderEscorts");
  await order.getByRole("button", { name: /Escort .*250 gold/ }).click();
  await expect(page.getByText("Call the council · 1/3")).toBeVisible();
  await page.reload();
  await open();
  await expect(page.locator(".guardedVote")).toHaveText(
    "The Iron Choir escort",
  );
  await order.scrollIntoViewIfNeeded();
  await page.screenshot({ path: ".cache/escorts.jpg" });
  await order.getByRole("button", { name: /Recall/ }).click();
  await expect(page.getByText("Call the council · 0/3")).toBeVisible();
  await expect(
    order.getByRole("button", { name: /Escort .*250 gold/ }),
  ).toBeDisabled();
});

test("Kingdoms warns a company when moving would cost the deciding vote", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    book = emptyBook();
  const c = w.road!,
    [a, b, d] = c.seats;
  c.pledges[0] = [a, b, d];
  for (const id of c.pledges[0]) w.map[id].owner = 0;
  for (const v of w.map) if (v.kind === "O" || v.kind === "T") v.owner = 0;
  c.escorts = { 0: { side: 0, at: b }, 1: { side: 0, at: d } };
  w.sides[0].position = a;
  w.sides[0].seen.push(a, b, d);
  c.ceremony = { side: 0, dawn: 4 };
  book.games[0] = w;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  await expect(
    page.getByText(/This company carries the deciding vote/),
  ).toBeVisible();
  await button(page, /Defend the crown/).click();
  await page.locator(".orderEscorts button").first().click();
  await button(page, "Close council").click();
  await expect(page.getByText(/Only 2 of 3 votes remain/)).toBeVisible();
});

for (const width of [390, 1366])
  test(
    "Kingdoms forecasts each tower hit and equips mobile cover at " + width,
    async ({ page }) => {
      const w = startWorld(0, false, false, undefined, "River", 2, true),
        book = emptyBook();
      await page.setViewportSize({ width, height: width === 390 ? 844 : 840 });
      w.sides[0].wood = 12;
      w.sides[0].save.ore = 16;
      w.map.find((v) => v.kind === "O")!.owner = 0;
      book.games[0] = w;
      await seedWorld(page, book);
      const open = async () => {
        await button(page, "Kingdoms").click();
        await button(page, "Resume · Day 1").click();
        await button(page, /War council/).click();
        await page.locator(".succession h2 button").click();
      };
      await open();
      const report = page.locator(".siegeForecast");
      const signal = report.getByRole("group", {
        name: "Highcastle siege signals",
      });
      await expect(signal).toContainText("Storm beacons");
      await expect(signal.locator("footer span")).toHaveText([
        "Shock",
        "Speed down",
        "Defense down",
        "2 turns",
      ]);
      await expect(report.locator(".targeted")).toHaveCount(9);
      await expect(report).toContainText("18% to 10%");
      await report.scrollIntoViewIfNeeded();
      await page.screenshot({ path: ".cache/cover-" + width + ".jpg" });
      await button(page, /Build mantlets/).click();
      await expect(report).toContainText("Mantlets ready");
      await expect(report).toContainText("one hit for 10%");
      await page.reload();
      await open();
      await expect(report).toContainText("Mantlets ready");
      await button(page, "Catapult").click();
      await expect(report.locator(".targeted")).toHaveCount(18);
    },
  );

for (const mode of ["ours", "rival"]) {
  test(
    "Middle Bank previews a countermarch before committing · " + mode,
    async ({ page }) => {
      const ours = mode === "ours";
      await page.setViewportSize({ width: ours ? 1366 : 390, height: 840 });
      await page.goto("/scripts/siege-review.html?counter=" + mode);
      const plan = page.getByRole("group", { name: "Countermarch" });
      await expect(plan).toContainText(
        ours ? "Your countermarch" : "Rival countermarch",
      );
      await expect(plan).toContainText(ours ? "Darius" : "Aldric");
      await expect(plan).toContainText("Shock");
      await expect(plan).toContainText("Speed down");
      const flag = button(page, /countermarch at Middle Bank/);
      await expect(flag).toContainText("5d");
      await flag.click();
      await expect(plan).toContainText("through day 42");
      await expect(plan).toBeInViewport({ ratio: 0.99 });
      await page.screenshot({ path: ".cache/field-plan-" + mode + ".jpg" });
      if (!ours) {
        await button(page, /Change captain/).click();
        const council = page.getByRole("dialog", { name: "Manage armies" });
        await council.getByTitle("Appoint commander").first().click();
        await button(page, /Save and lead/).click();
        await expect(plan).toContainText(
          "Your current captain avoids the trap",
        );
        await expect(flag).toContainText("5d");
      }
      await expect(button(page, /Attack army/)).toBeEnabled();
      await button(page, /Attack army/).click();
      await expect(page.locator(".arena")).toBeVisible({ timeout: 18000 });
    },
  );
}

for (const mode of ["beacons", "sappers"]) {
  test(
    "Ironhold rehearses the " + mode + " assault without a save",
    async ({ page }) => {
      const width = mode === "beacons" ? 1366 : 390;
      await page.setViewportSize({ width, height: 840 });
      await page.goto("/scripts/siege-review.html?signals=" + mode);
      const report = page.locator(".siegeForecast");
      await expect(report).toContainText("Aldric 65%");
      const signal = report.getByRole("group", {
        name: "Highcastle siege signals",
      });
      await expect(signal).toContainText(
        mode === "beacons" ? "2/2 roads" : "Sappers in position",
      );
      await expect(page.locator(".survey")).toHaveCount(0);
      const keep = page.locator('.mapPlace[data-site="26"]');
      await expect(keep.locator(".stormLights i")).toHaveCount(
        mode === "beacons" ? 2 : 0,
      );
      await signal.scrollIntoViewIfNeeded();
      await page.screenshot({ path: ".cache/signal-" + mode + ".jpg" });
      await expect(button(page, /Begin siege/)).toBeEnabled();
      await button(page, /Begin siege/).click();
      await expect(page.locator(".arena")).toBeVisible({ timeout: 18000 });
    },
  );
}

for (const width of [390, 1280])
  test(
    "Kingdoms fires a 3D bolt at each exposed attacker during a covered siege at " +
      width,
    async ({ page }) => {
      const w = startWorld(0, false, false, undefined, "River", 2, true),
        book = emptyBook();
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      w.sides[0].save.xp.fill(1000);
      await page.setViewportSize({ width, height: width === 390 ? 844 : 720 });
      w.road!.mantlets = { 0: true };
      w.pending = { type: "gate", at: 26, attacker: 0 };
      book.games[0] = w;
      await seedWorld(page, book);
      await button(page, "Kingdoms").click();
      await button(page, "Resume · Day 1").click();
      await expect(page.locator(".siegeHud")).toContainText("Covered");
      await expect(page.getByLabel("3D battlefield")).toHaveAttribute(
        "data-volley",
        "3",
        { timeout: 15000 },
      );
      await expect(page.getByLabel("3D battlefield")).toHaveAttribute(
        "data-arena",
        "causeway",
      );
      await page.screenshot({ path: ".cache/covered-siege-" + width + ".jpg" });
      await page.getByLabel("Pause").click();
      await page.getByLabel("Switch camera angle").click();
      await expect(page.getByLabel("3D battlefield")).toHaveAttribute(
        "data-camera",
        "diagonal",
      );
      await page.screenshot({ path: ".cache/covered-angle-" + width + ".jpg" });
      expect(errors).toEqual([]);
    },
  );

test("Kingdoms quotes Grand training and restores level and XP after Max", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    book = emptyBook();
  w.sides[0].save.xp.fill(694);
  w.sides[0].save.trainingXp = 130;
  book.games[0] = w;
  await seedWorld(page, book);
  const open = async () => {
    await button(page, "Kingdoms").click();
    await button(page, "Resume · Day 1").click();
    await button(page, "Knights").click();
  };
  await open();
  const panel = page.locator(".training");
  await expect(panel).toContainText("94 / 108 XP");
  await panel.getByRole("button", { name: /Max.*130 XP/ }).click();
  await expect(panel).toContainText("Level 9");
  await page.reload();
  await open();
  await expect(panel).toContainText("0 / 124 XP");
  await expect(panel.getByRole("button", { name: /Max/ })).toBeDisabled();
});

for (const width of [390, 1366])
  test(
    "Kingdoms challenges a coronation without marching and preserves the hearing at " +
      width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 800 });
      const w = startWorld(0, false, false, undefined, "River", 2, true),
        book = emptyBook();
      const c = w.road!,
        [from, a, b, target] = c.seats;
      c.pledges[0] = [from];
      c.pledges[1] = [a, b, target];
      for (const id of [a, b, target]) w.map[id].owner = 1;
      w.map[from].owner = 0;
      w.sides[0].position = from;
      w.sides[0].seen.push(...c.seats);
      w.sides[0].save.gold = 400;
      w.sides[1].position = target;
      for (const v of w.map) if (v.kind === "O" || v.kind === "T") v.owner = 1;
      c.escorts = { 0: { side: 1, at: a }, 1: { side: 1, at: b } };
      c.ceremony = { side: 1, dawn: 4 };
      book.games[0] = w;
      await seedWorld(page, book);
      const open = async () => {
        await button(page, "Kingdoms").click();
        await button(page, "Resume · Day 1").click();
      };
      await open();
      await button(page, /Stop Darius/).click();
      const council = page.getByRole("dialog", { name: "War council" });
      const offer = council.getByRole("button", {
        name: /^Challenge .*400 gold/,
      });
      await expect(offer).toHaveCount(1);
      await expect(offer).toBeVisible();
      expect(
        await council.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThan(2);
      await page.screenshot({ path: ".cache/appeal-" + width + ".jpg" });
      await offer.click();
      await expect(
        council.getByText("Hearing · Day 8", { exact: true }),
      ).toHaveCount(2);
      await page.reload();
      await open();
      await button(page, /War council/).click();
      await expect(council.getByText(/You challenged Darius/)).toBeVisible();
      await expect(council.getByText("Call the council · 0/3")).toBeDisabled();
      await expect(offer).toHaveCount(0);
      const seals = council.getByRole("group", { name: "Council votes" });
      await expect(seals.getByRole("button")).toHaveCount(5);
      await expect(seals.locator("i").first()).toHaveCSS(
        "background-image",
        /knights\.webp/,
      );
      await expect(seals.locator("i").last()).toHaveCSS(
        "background-image",
        /knights\.webp/,
      );
      await expect(seals.locator('[data-seat="Hearing"]')).toHaveCount(2);
      await seals
        .getByRole("button", {
          name: "Inspect " + w.map[target].name + " · Hearing",
        })
        .click();
      await expect(council.locator("#council-seat-" + target)).toBeFocused();
    },
  );

for (const width of [390, 1366])
  test(
    "Kingdoms follows a regional story across dawn and saves an heirloom at " +
      width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 840 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      const w = startWorld(0, false, false, undefined, "River", 2, true),
        book = emptyBook();
      const p = w.sides[0];
      const [seat, stop] = w.road!.supply[0];
      p.position = stop;
      p.seen.push(seat, stop);
      w.map[seat].owner = w.map[stop].owner = 0;
      book.games[0] = w;
      await seedWorld(page, book);
      const open = async () => {
        await button(page, "Kingdoms").click();
        await button(page, /Resume · Day/).click();
        await button(page, "Chronicle").click();
        await page
          .locator(".regionBook .storySeal")
          .filter({ hasText: "A horse called Sunday" })
          .click();
      };
      await open();
      const pageOf = page.getByRole("dialog", {
        name: "A horse called Sunday",
      });
      await expect(pageOf.getByText("Nell · Courier")).toBeVisible();
      expect(
        await pageOf.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThan(2);
      // Wait for both real textures, including a cold browser on a busy GPU.
      for (const cell of [
        pageOf.locator(".valleyScene"),
        pageOf.locator(".gearArt"),
      ])
        await cell.evaluate(async (el) => {
          const img = new Image();
          img.src = getComputedStyle(el).backgroundImage.slice(5, -2);
          await img.decode();
        });
      await page.screenshot({ path: ".cache/valley-" + width + ".jpg" });
      await pageOf.getByRole("button", { name: /Outfit a search/ }).click();
      await expect(pageOf.getByText(/Your company has arrived/)).toBeVisible();
      await pageOf.getByRole("button", { name: /Show on map/ }).click();
      await expect(
        page.locator('.mapPlace[data-site="' + stop + '"] .districtMark'),
      ).toBeVisible();
      await page.locator(".destination .storySeal").click();
      await pageOf.getByRole("button", { name: /Send a wagon/ }).click();
      await expect(pageOf.getByText(/A reply will arrive/)).toBeVisible();
      await button(page, "Close story").click();
      await button(page, "End turn").click();
      await expect(page.locator(".warTime")).toContainText("Day 2");
      await page.reload();
      await open();
      await expect(pageOf.getByText(/Iron Vigil · 12%/)).toBeVisible();
      await page.screenshot({ path: ".cache/valley-ending-" + width + ".jpg" });
      await pageOf
        .getByRole("button", { name: /Epic Windrider Boots/ })
        .click();
      await expect(pageOf.getByText("Available in Knights")).toBeVisible();
      await page.reload();
      await open();
      await expect(pageOf.getByText("Available in Knights")).toBeVisible();
      await expect(
        pageOf.getByRole("button", { name: /Epic Windrider/ }),
      ).toHaveCount(0);
      await button(page, "Close story").click();
      await expect(page.locator(".regionBook")).toContainText(
        "1 story settled",
      );
      await page.locator(".regionBook").scrollIntoViewIfNeeded();
      await page.screenshot({ path: ".cache/region-book-" + width + ".jpg" });
    },
  );

test("Kingdoms shows the breakout deadline and navigates to the carter’s grain network", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    book = emptyBook();
  w.day = 14;
  w.road!.breakoutDay = 18;
  for (const id of w.road!.supply[1]) w.map[id].owner = 0;
  const estate = 34;
  w.sides[0].seen.push(estate);
  w.sides[0].position = w.road!.supply[1][0];
  book.games[0] = w;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 14").click();
  await expect(page.locator(".destination")).toContainText(
    "Expect a breakout from day 18",
  );
  await button(page, /War council/).click();
  const panel = page.getByRole("dialog", { name: "War council" });
  await expect(
    panel.getByText("Highcastle runs out of grain on day 18"),
  ).toBeVisible();
  await panel
    .locator(".grainPact")
    .getByRole("button", { name: w.map[estate].name, exact: true })
    .click();
  await page.locator(".destination .storySeal").click();
  await expect(
    page.getByRole("dialog", { name: "The last sheaf" }),
  ).toContainText("Kit · Royal carter");
});

for (const width of [390, 1366])
  test(
    "Kingdoms compares two routes to a grain village and changes companies without moving at " +
      width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 840 });
      const w = startWorld(0, false, false, undefined, "River", 2, true),
        book = emptyBook();
      const [a, b] = w.road!.supply[1],
        p = w.sides[0];
      p.companies = [{ id: 1, position: 25, team: [5, 6], moves: 2 }];
      p.save.roster.push(5, 6);
      p.seen = w.map.map((_, i) => i);
      for (const [i, v] of w.map.entries())
        if (v.kind !== "C") {
          if (production[v.kind]) v.owner = 0;
          else v.next = 18;
        }
      p.position = a;
      w.road!.breakoutDay = 6;
      book.games[0] = w;
      await seedWorld(page, book);
      await button(page, "Kingdoms").click();
      await button(page, "Resume · Day 1").click();
      await button(page, /War council/).click();
      await button(page, "Compare company routes").click();
      const choice = page.getByLabel("Compare routes to");
      await expect(choice).toHaveValue(String(b));
      const options = page.locator(".councilRoutes button");
      await expect(options).toHaveCount(2);
      await choice.selectOption(String(a));
      await expect(options).toHaveCount(1);
      await expect(options.first()).toContainText("Stationed");
      await choice.selectOption(String(b));
      const wing = options.filter({ hasText: "Company II" });
      await expect(wing).toContainText("250 MP");
      const council = page.getByRole("dialog", { name: "War council" });
      expect(
        await council.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThan(2);
      await page.screenshot({ path: ".cache/route-compare-" + width + ".jpg" });
      await wing.click();
      await expect(council).not.toBeVisible();
      await expect(button(page, /Lead army 2/)).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(button(page, /Lead army 2/)).toContainText("250 MP");
      await expect(
        page.locator('.mapPlace[data-site="' + b + '"]'),
      ).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator('.mapPlace[data-site="25"]')).toHaveAttribute(
        "aria-label",
        /Your company/,
      );
    },
  );

for (const width of [390, 1366])
  test(
    "Kingdoms pauses before a new contact on the road at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      const w = startWorld(0, false, false, undefined, "River", 2, true),
        book = emptyBook(),
        [p, r] = w.sides;
      p.built = [8];
      p.moves = 3;
      p.seen = w.map.map((_, i) => i);
      for (const v of w.map)
        if (v.kind !== "C") {
          v.next = 18;
          v.owner = null;
        }
      r.position = 19;
      r.save.xp.fill(xpAtLevel(r.save, 30));
      book.games[0] = w;
      await seedWorld(page, book);
      await button(page, "Kingdoms").click();
      await button(page, "Resume · Day 1").click();
      const site = page.locator('.mapPlace[data-site="19"]');
      await site.press("Enter");
      await expect(page.getByLabel("Scouting report")).toHaveCount(0);
      await site.press("Enter");
      const alarm = page.locator(".marchHalt");
      await expect(alarm).toContainText("295 MP left");
      await expect(page.getByLabel("Scouting report")).toContainText(
        "Outmatched",
      );
      await expect(button(page, "Attack army")).toBeEnabled();
      await button(page, "Review army").click();
      await expect(alarm).toBeInViewport();
      await page.screenshot({ path: ".cache/first-contact-" + width + ".jpg" });
      await page.reload();
      await button(page, "Kingdoms").click();
      await button(page, "Resume · Day 1").click();
      await expect(page.getByLabel("Scouting report")).toContainText(
        "Outmatched",
      );
      await expect(
        button(page, /Find company · 295 movement points/),
      ).toBeVisible();
    },
  );

for (const width of [390, 1366])
  test(
    "Kingdoms treats a field defeat once and saves the rally at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const w = startWorld(0, false, false, undefined, "River", 2, true),
        book = emptyBook(),
        [p, r] = w.sides;
      p.save.gold = 240;
      p.save.ore = 4;
      p.seen = w.map.map((_, i) => i);
      for (const v of w.map)
        if (v.kind !== "C") {
          v.next = 18;
          v.owner = null;
        }
      p.save.roster.push(4, 5, 6, 7);
      const approach = navigation(w, 0).plan(19)!.steps;
      p.companies = [
        { id: 1, position: approach.at(-4)!, moves: 2, team: [4, 5, 6, 7] },
      ];
      r.position = 19;
      r.save.xp.fill(xpAtLevel(r.save, 30));
      w.pending = { type: "field", at: 19, attacker: 0 };
      book.games[0] = w;
      await seedWorld(page, book);
      await button(page, "Kingdoms").click();
      await button(page, "Resume · Day 1").click();
      await playOut(page);
      const panel = page.getByRole("region", { name: /Regroup Company I/ });
      await expect(panel).toBeVisible();
      await expect(panel).toContainText("Heal 4 wounded");
      await expect(button(page, /Rally the watch/)).toBeDisabled();
      await panel.scrollIntoViewIfNeeded();
      expect(
        await panel.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThan(2);
      await page.screenshot({ path: ".cache/field-rally-" + width + ".jpg" });
      await button(page, /Hire surgeons/).click();
      await expect(page.locator(".rallied")).toContainText("Regeneration");
      await button(page, /Review Company II/).click();
      await expect(button(page, /Lead army 2/)).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(button(page, /Lead army 2/)).toContainText("250 MP");
      await expect(button(page, "Attack army")).toBeEnabled();
      await expect(page.getByLabel("Gold 0")).toBeVisible();
      await page.reload();
      await button(page, "Kingdoms").click();
      await button(page, "Resume · Day 1").click();
      await expect(page.locator(".rallied")).toContainText("Regeneration");
      await expect(page.getByLabel("Gold 0")).toBeVisible();
      await expect(button(page, /Hire surgeons/)).toHaveCount(0);
    },
  );

for (const width of [390, 1366])
  test(
    "Kingdoms recommends a reachable vote before the coronation at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const w = startWorld(0, false, false, undefined, "River", 2, true),
        book = emptyBook(),
        [p, r] = w.sides;
      const c = w.road!,
        [a, b, d] = c.seats;
      p.seen = w.map.map((_, i) => i);
      for (const v of w.map)
        if (v.kind !== "C") {
          if (production[v.kind]) v.owner = 1;
          else v.next = 18;
        }
      c.pledges[1] = [a, b, d];
      r.position = d;
      r.companies = [
        { id: 1, team: [5, 9], moves: 2, position: a },
        { id: 2, team: [2, 3], moves: 2, position: b },
      ];
      c.ceremony = { side: 1, dawn: 3 };
      p.built = [8];
      p.companies = [
        { id: 1, team: [4, 7], position: w.map[b].links[0], moves: 3 },
      ];
      p.save.roster.push(4, 7);
      p.moves = 0;
      book.games[0] = w;
      await seedWorld(page, book);
      await button(page, "Kingdoms").click();
      await button(page, "Resume · Day 1").click();
      await button(page, /Stop Darius/).click();
      const tip = button(page, /Contest .*Inspect route/);
      await expect(tip).toContainText(w.map[b].name);
      await expect(tip).toContainText("Today");
      await page.screenshot({ path: ".cache/response-" + width + ".jpg" });
      await tip.click();
      await expect(button(page, /Lead army 2/)).toContainText("375 MP");
      await expect(button(page, /Lead army 2/)).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(
        page.locator('.mapPlace[data-site="' + b + '"]'),
      ).toHaveAttribute("aria-pressed", "true");
      await expect(button(page, "Attack army")).toBeEnabled();
    },
  );

for (const tier of [1, 2, 3])
  test("Ironhold district kit and plans at tier " + tier, async ({ page }) => {
    test.setTimeout(80000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    const book = emptyBook(),
      w = startWorld(0),
      p = w.sides[0];
    book.games[0] = w;
    p.castleTier = tier;
    p.built =
      tier === 1
        ? []
        : tier === 2
          ? [0, 1, 3, 4, 8]
          : [0, 1, 2, 3, 4, 5, 6, 7, 8];
    p.upgrades = Object.fromEntries(
      p.built.map((id) => [id, tier === 2 && id === 3 ? 1 : tier]),
    );
    p.seen.push(...w.map.flatMap((s, id) => (s.kind === "S" ? [id] : [])));
    await page.setViewportSize({ width: 1450, height: 940 });
    await seedWorld(page, book);
    const click = (name: string) => button(page, name).click();
    await click("Kingdoms");
    await click("Resume · Day 1");
    await click("Castle");
    const town = page.locator(".keepVista");
    const info = page.locator(".plotInfo");
    const canvas = town.locator(
      "canvas[data-terrain=ready][data-kit=ironhold]",
    );
    await expect(canvas).toBeVisible({ timeout: 15000 });
    const shot = async (name: string) => {
      await page.waitForTimeout(600);
      await town.screenshot({
        path: ".cache/ward-" + tier + "-" + name + ".jpg",
        quality: 94,
      });
    };
    await shot("full");
    if (tier === 3) {
      // Click the actual smithy roof with the plot markers off.
      const bounds = await canvas.boundingBox();
      await canvas.click({
        position: {
          x: bounds!.width / 2 + 0.315 * bounds!.height,
          y: bounds!.height * 0.665,
        },
      });
    } else {
      if (tier === 2) await click("Plots");
      await town.locator("[data-plot='3']").click();
    }
    await expect(info).toContainText("Blacksmith");
    if (tier < 3) {
      await click("Preview");
      await expect(town.locator(".capitalView")).toHaveAttribute(
        "data-preview",
        "3",
      );
      await shot("preview");
      await click("Hide preview");
      await expect(town.locator(".capitalView")).toHaveAttribute(
        "data-preview",
        "-1",
      );
      if (tier === 2) {
        await expect(info).toContainText("+4 ore");
        await expect(info).toContainText("+8 ore");
        await expect(info).toContainText("Need 3 stone");
      }
    } else await expect(info).toContainText("Fully upgraded");
    await shot("plot");
    await click("Close plot");
    if (tier === 2) await click("Plots");
    if (tier === 3 && (await button(page, "Full screen castle").count())) {
      await click("Full screen castle");
      await expect(town).toHaveJSProperty("clientHeight", 940);
      await click("Exit full screen");
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await shot("touch");
    await click("Plots");
    await shot("labels");
    await town.locator("[data-plot='3']").click();
    if (tier < 3) await click("Preview");
    await shot("touch-plot");
    if (tier === 1) {
      await info.getByRole("button", { name: /Build/ }).click();
      await expect(info).toContainText("2 days left");
      await expect(town.locator(".capitalView")).toHaveAttribute(
        "data-preview",
        "-1",
      );
      await shot("work");
    }
    if (tier === 2) {
      await info.getByRole("button", { name: "Quarry" }).click();
      await expect(page.locator(".atlasStage")).toBeVisible();
      await expect(
        page.locator(".mapPlace[aria-pressed=true]"),
      ).toBeInViewport();
    }
    expect(errors).toEqual([]);
  });

test("Ironhold construction works in the illustrated fallback without WebGL", async ({
  page,
}) => {
  const book = emptyBook(),
    w = startWorld(0),
    p = w.sides[0];
  book.games[0] = w;
  p.built = [0, 1, 4, 7];
  p.castleTier = 2;
  p.upgrades = { 0: 2, 4: 2 };
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith("webgl")
        ? null
        : original.call(this, type, ...args);
    };
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  await button(page, "Castle").click();
  const town = page.locator(".keepVista");
  await expect(
    town.locator(".capitalPainting[data-terrain=ready]"),
  ).toBeVisible();
  await town.screenshot({ path: ".cache/ward-flat.jpg" });
  await town.locator("[data-plot='3']").click();
  await button(page, "Preview").click();
  await expect(town.locator(".capitalView")).toHaveAttribute(
    "data-preview",
    "3",
  );
  await town.screenshot({ path: ".cache/ward-flat-preview.jpg" });
  await town.locator(".plotInfo .secondary").click();
  await expect(town.locator(".plotInfo")).toContainText("2 days left");
  await page.setViewportSize({ width: 390, height: 844 });
  await button(page, "Close plot").click();
  await expect(town.locator("[data-state=building]")).toBeInViewport();
  await town.screenshot({ path: ".cache/ward-flat-touch.jpg" });
  expect(errors).toEqual([]);
});

test("Ironhold mirrors the keep and freight routes at all three map scales", async ({
  page,
}) => {
  const book = emptyBook(),
    w = startWorld(0, false, false, undefined, "Highroad", 2, true);
  book.games[0] = w;
  const p = w.sides[0],
    gold = w.opening!.payroll;
  p.built = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  p.castleTier = 3;
  p.upgrades = Object.fromEntries(p.built.map((i) => [i, i === 3 ? 2 : 3]));
  p.work = { id: 3, ready: 3 };
  for (const id of [gold, 19, 74, 95, w.opening!.mill]) {
    w.map[id].owner = 0;
    p.seen.push(id);
  }
  w.map[gold].repairsUntil = 3;
  await page.setViewportSize({ width: 1550, height: 940 });
  await seedWorld(page, book);
  const click = (label: string) => button(page, label).click();
  await click("Kingdoms");
  await click("Resume · Day 1");
  const stage = page.locator(".overland"),
    ward = page.locator(".mapWard");
  await expect(ward).toHaveAttribute("data-tier", "3");
  await expect(ward).toHaveAttribute("data-plots", "0,1,2,3,4,5,6,7,8");
  await expect(ward).toHaveAttribute("data-project", "3");
  await expect(ward.locator(".smithLight")).toBeAttached();
  const freight = page.locator(
    "[data-loading='" + gold + "'][data-delivery='18']",
  );
  await expect(freight).toHaveCount(1);
  await expect(page.locator("[data-repairs=true]")).toHaveCount(1);
  await expect(page.locator(".millYard")).toHaveCount(1);
  await click("Map animation");
  await expect(freight).toHaveCSS("animation-play-state", "paused");
  const checkFrame = async () => {
    const result = await freight.evaluate((el) => {
      const stage = el.closest(".overland") as HTMLElement;
      const frame = stage.getBoundingClientRect(),
        zoom = frame.width / stage.clientWidth;
      const rect = el.getBoundingClientRect();
      const path = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "path",
      );
      path.setAttribute("d", getComputedStyle(el).offsetPath.split('"')[1]);
      const at = path.getPointAtLength(
        (parseFloat(getComputedStyle(el).offsetDistance) *
          path.getTotalLength()) /
          100,
      );
      const canvas = stage.querySelector(".mapDetail") as HTMLCanvasElement;
      return {
        error: Math.hypot(
          (rect.x + rect.width * 0.5 - frame.x) / zoom - at.x,
          (rect.y + rect.height * 0.77 - frame.y) / zoom - at.y,
        ),
        pixels: canvas.width * canvas.height,
        sprites: Number(canvas.dataset.painted),
      };
    });
    expect(result.error).toBeLessThan(3);
    expect(result.pixels).toBeLessThanOrEqual(4000000);
    expect(result.sprites).toBeGreaterThan(0);
    return result;
  };
  const travel = await checkFrame();
  await page.screenshot({ path: ".cache/ironhold-industries.jpg" });
  for (let i = 0; i < 4; i++) await click("Zoom in");
  await expect(stage).toHaveAttribute("data-zoom", "near");
  expect((await checkFrame()).sprites).toBeLessThan(travel.sprites);
  await click("Find home castle");
  await page.screenshot({ path: ".cache/ironhold-gate.jpg" });
  await page.locator(".mapPlace[data-site='" + gold + "']").focus();
  await page.locator(".mapPlace[data-site='" + gold + "']").press("Enter");
  await expect(page.locator(".destination")).toContainText(
    "Repairs until day 3",
  );
  await page.screenshot({ path: ".cache/ironhold-zoom.jpg" });
  for (let i = 0; i < 6; i++) await click("Zoom out");
  await expect(stage).toHaveAttribute("data-zoom", "far");
  await expect(freight).toBeHidden();
  await page.screenshot({ path: ".cache/ironhold-routes.jpg" });
  await click("Map animation");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".worldMap")).toHaveAttribute(
    "data-paused",
    "true",
  );
  await click("End turn");
  await click("End turn");
  await expect(page.locator("[data-repairs=true]")).toHaveCount(0);
  await expect(ward).not.toHaveAttribute("data-project", "3");
});

for (const width of [390, 1366])
  test(
    "Forward supply post requotes the march at " + width + "px",
    async ({ page }) => {
      const book = emptyBook();
      const w = startWorld(0, false, false, undefined, "Highroad", 2, true);
      book.games[0] = w;
      const p = w.sides[0];
      p.seen = w.map.map((_, i) => i);
      for (const v of w.map)
        if (v.z === 4 && v.x >= 2 && v.x <= 7) {
          v.level = 1;
          v.kind = "G";
          v.owner = v.x <= 3 ? 0 : null;
        }
      p.position = 88;
      p.wood = p.stone = 6;
      p.save.gold = 500;
      await page.setViewportSize({ width, height: 844 });
      await seedWorld(page, book);
      const resume = async () => {
        await button(page, "Kingdoms").click();
        await button(page, "Resume · Day 1").click();
        const site = page.locator('.mapPlace[data-site="20"]');
        await site.focus();
        await site.press("Enter");
      };
      await resume();
      const panel = page.getByRole("region", { name: "March supplies" });
      await expect(panel).toContainText("Save 140 MP");
      const marker = page.locator("svg.ridePath [data-forage]");
      await expect(marker).toHaveCount(1);
      await panel.scrollIntoViewIfNeeded();
      await page.screenshot({ path: ".cache/forage-" + width + ".jpg" });
      await panel.getByRole("button", { name: /Fortify Starbridge/ }).click();
      await expect(panel).toHaveCount(0);
      await expect(marker).toHaveCount(0);
      await expect(page.locator(".destination")).toContainText(
        "132 movement points",
      );
      await page.reload();
      await resume();
      await expect(page.locator(".destination")).toContainText(
        "132 movement points",
      );
    },
  );

for (const width of [390, 1366])
  test(
    "Ironhold letters offer two endings and keep the chosen fort after reload at " +
      width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const w = startWorld(0, false, false, undefined, "River", 2, true),
        book = emptyBook(),
        p = w.sides[0];
      book.games[0] = w;
      p.position = 19;
      p.seen.push(19);
      w.map[19].owner = 0;
      await seedWorld(page, book);
      const title = "Three knocks for daylight",
        dialog = page.getByRole("dialog", { name: title });
      const resume = async () => {
        await button(page, "Kingdoms").click();
        await button(page, "Resume · Day 1").click();
        await button(page, "Chronicle").click();
      };
      await resume();
      const chapter = page.locator(".regionBook"),
        filter = chapter.getByLabel("Story districts");
      await expect(chapter.locator(".taleChapter")).toHaveCount(8);
      await expect(chapter.locator(".storySeal,.unwritten")).toHaveCount(24);
      await chapter
        .locator(".letterHeader h2")
        .evaluate((el) => el.scrollIntoView({ block: "start" }));
      await page.screenshot({ path: ".cache/post-book-" + width + ".jpg" });
      await chapter.getByRole("button", { name: new RegExp(title) }).click();
      await button(page, "Take the letter").click();
      await expect(dialog.locator("article")).toHaveCount(2);
      await dialog.locator(".valleyScene").evaluate(async (el) => {
        const img = new Image();
        img.src = getComputedStyle(el).backgroundImage.slice(5, -2);
        await img.decode();
      });
      expect(
        await dialog.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThan(2);
      await page.screenshot({ path: ".cache/post-paths-" + width + ".jpg" });
      await button(page, "Close letter").click();
      await filter.selectOption("active");
      await expect(chapter.locator(".taleChapter")).toHaveCount(1);
      await page.reload();
      await resume();
      await chapter.getByRole("button", { name: new RegExp(title) }).click();
      await button(page, "Foxbridge · Show on map").click();
      for (const id of [87, 93])
        await expect(
          page.locator('.mapPlace[data-site="' + id + '"] .postMark'),
        ).toBeVisible();
      await page.screenshot({ path: ".cache/post-map-" + width + ".jpg" });
      const spot = page.locator(".destination");
      await spot.getByRole("button", { name: "Capture Gold mine" }).click();
      await expect(spot).toContainText("Company here");
      await spot.getByRole("button", { name: new RegExp(title) }).click();
      await button(page, "Deliver at Foxbridge").click();
      await expect(dialog.getByRole("status")).toContainText(
        "Foxbridge fortified",
      );
      await button(page, "Close letter").click();
      await expect(
        page.locator('.mapPlace[data-site="93"] .postMark'),
      ).toHaveCount(0);
      await page.reload();
      await resume();
      await expect(chapter).toContainText("1 story settled out of 24");
      await filter.selectOption("courier");
      await chapter.getByRole("button", { name: new RegExp(title) }).click();
      await expect(dialog.getByRole("status")).toContainText(
        "Foxbridge fortified",
      );
      await expect(
        dialog.getByRole("button", { name: /^Deliver/ }),
      ).toHaveCount(0);
      await expect(dialog).toContainText("The sheriff rides out");
      expect(errors).toEqual([]);
    },
  );

for (const width of [390, 1366])
  test(
    "Ironhold intercepts one royal dispatch and delivers the opening bonus at " +
      width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const w = startWorld(0, false, false, undefined, "River", 2, true),
        book = emptyBook(),
        p = w.sides[0];
      book.games[0] = w;
      w.day = 19;
      p.position = 113;
      p.seen.push(113);
      w.hall!.freed = true;
      w.map[84].owner = 0;
      if (production[w.map[113].kind]) w.map[113].owner = 0;
      else w.map[113].next = 25;
      await seedWorld(page, book);
      const resume = async () => {
        await button(page, "Kingdoms").click();
        await button(page, "Resume · Day 19").click();
        await button(page, "Chronicle").click();
        await page.locator(".royalMail summary").click();
      };
      await resume();
      const post = page.locator(".royalMail");
      await expect(post.locator("article")).toHaveCount(3);
      await post.evaluate((el) => el.scrollIntoView({ block: "start" }));
      await page.screenshot({ path: ".cache/dispatches-" + width + ".jpg" });
      await button(page, "Intercept A knife in the king’s pie").click();
      const dialog = page.getByRole("dialog", {
        name: "A knife in the king’s pie",
      });
      await expect(dialog).toContainText("Intercepted on day 19");
      await expect(dialog).toContainText("Two former captives");
      await expect(dialog).toContainText("+80 gems");
      await expect(dialog).toContainText("Company here");
      await dialog.getByRole("button", { name: /^Deliver at/ }).click();
      await expect(dialog).toContainText("2 left");
      await expect(dialog).toContainText("Eleven cells swing open");
      await page.screenshot({
        path: ".cache/dispatch-result-" + width + ".jpg",
        animations: "disabled",
      });
      await page.reload();
      await resume();
      await expect(post).toContainText("Next on day 22");
      await expect(post.locator("button:disabled")).toHaveCount(2);
      await page.locator(".postFavours summary").click();
      await expect(page.locator(".postFavours")).toContainText(
        "Counterattack + Regeneration",
      );
      expect(
        await page
          .locator(".regionBook")
          .evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThan(2);
      await button(page, "Map").click();
      const gate = page.locator('.mapPlace[data-site="26"]');
      await gate.focus();
      await gate.press("Enter");
      await expect(
        page.getByRole("region", { name: "Battle favour" }),
      ).toContainText("Inside the keep · 2 left");
    },
  );

for (const width of [390, 1366])
  test(
    "Ironhold illustrated book compares all endings without writing a save at " +
      width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      await page.goto("/scripts/letters-review.html");
      await expect(page.locator(".warBook")).toBeVisible({ timeout: 6000 });
      const pages = page.locator(".folioRibbon button");
      await expect(pages).toHaveCount(24);
      await button(page, "Next tale").click();
      await expect(page.locator(".warBookText")).toContainText(
        "Shore up the lower gallery",
      );
      await button(page, "Ending II").click();
      await expect(page.locator(".warBookText")).toContainText(
        "Put the miners on the toll road",
      );
      await page.keyboard.press("ArrowRight");
      await expect(page.locator(".warBook footer")).toContainText(
        "Page 2 of 24",
      );
      await pages.nth(1).focus();
      await page.keyboard.press("ArrowRight");
      await expect(page.locator(".warBook footer")).toContainText(
        "Page 3 of 24",
      );
      for (let i = 0; i < 24; i++) {
        await pages.nth(i).click();
        await expect(page.locator(".warBookPlate h3")).toHaveText(
          (await pages.nth(i).getAttribute("title"))!,
        );
        expect(
          await page
            .locator(".warBook")
            .evaluate((el) => el.scrollWidth - el.clientWidth),
        ).toBeLessThan(2);
      }
      await expect(button(page, "Next tale")).toBeDisabled();
      await button(page, "A knife in the king’s pie").click();
      await button(page, "Ending I").click();
      await expect(page.locator(".warBookText")).toContainText(
        "Two former captives",
      );
      await page.screenshot({
        path: ".cache/folio-" + width + ".jpg",
        animations: "disabled",
      });
      expect(
        await page.evaluate(async () =>
          (await indexedDB.databases()).map((x) => x.name),
        ),
      ).not.toContain("oathbound");
      expect(errors).toEqual([]);
    },
  );

for (const width of [390, 1366])
  test(
    "Kingdoms reopens a finished Ironhold history in delivery order at " +
      width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const w = startWorld(0, false, false, undefined, "River", 2, true);
      const book = emptyBook();
      w.day = 25;
      w.winner = 1;
      w.road!.ending = "Coronation";
      w.letters = {
        seam: { taken: 2, choice: 0, delivered: 5 },
        stag: { taken: 1, choice: 1, delivered: 4 },
      };
      book.games[0] = w;
      await seedWorld(page, book);
      const open = async () => {
        await button(page, "Kingdoms").click();
        await button(page, /Tales of Ironhold · 2 of 24/).click();
      };
      await open();
      const dialog = page.getByRole("dialog", { name: "Tales of Ironhold" });
      await expect(dialog).toContainText("The flag in the poppies");
      await button(page, "Next tale").click();
      await expect(dialog).toContainText("Three knocks for daylight");
      await page.screenshot({
        path: ".cache/finished-" + width + ".jpg",
        animations: "disabled",
      });
      await button(page, "Close endings").click();
      await expect(dialog).toBeHidden();
      await page.reload();
      await open();
      await expect(dialog).toContainText("Page 1 of 2");
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
    },
  );

test("Kingdoms sorts by highest level without changing recruitment or party order", async ({
  page,
}) => {
  const w = startWorld(0),
    book = emptyBook(),
    s = w.sides[0].save;
  s.roster.push(4, 5);
  for (const [id, level] of [2, 3, 7, 2, 4, 8].entries())
    s.xp[id] = xpAtLevel(s, level);
  book.games[0] = w;
  await seedWorld(page, book);
  const click = (label: string) => button(page, label).click();
  await click("Kingdoms");
  await click("Resume · Day 1");
  await click("Choose party");
  await expect(page.locator(".candidateName b")).toHaveText(["Osric", "Finn"]);
  await expect(
    page.locator(".deployed button[aria-label^=Select]").first(),
  ).toHaveAttribute("aria-label", "Select Aldric");
  await click("Close party picker");
  await click("Knights");
  const list = page.locator(".rosterName");
  const highest = ["Osric", "Gareth", "Finn", "Rowan", "Aldric", "Elara"].map(
    (name) => new RegExp("^" + name),
  );
  await expect(list).toHaveText(highest);
  await expect(button(page, "Clear knight filters")).toHaveCount(0);
  await click("Filter knights");
  await expect(page.getByLabel("Sort by")).toHaveValue("Highest level");
  await page.getByLabel("Sort by").selectOption({ label: "Recruitment order" });
  await click("Show 6 knights");
  await expect(list.first()).toContainText("Aldric");
  await click("Clear knight filters");
  await expect(list).toHaveText(highest);
  await click("Filter knights");
  await page.getByLabel("Sort by").selectOption({ label: "Lowest level" });
  await click("Reset all");
  await expect(page.getByLabel("Sort by")).toHaveValue("Highest level");
});

for (const width of [390, 1366])
  test(
    "Grand Blackwood opens both routes and keeps a sanctuary oath at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const w = startWorld(1, false, false, undefined, "", 2, true);
      const book = emptyBook();
      book.last = 1;
      book.games[1] = w;
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.setDefaultTimeout(7500);
      w.day = 11;
      const b = w.bells!,
        p = w.sides[0];
      p.position = b.shrines[0];
      w.map[p.position].next = 17;
      b.rescued = [10, 27];
      b.graves = [2];
      b.risen = [30];
      await seedWorld(page, book);
      const click = (label: string | RegExp) => button(page, label).click();
      const open = async () => {
        await click("Kingdoms");
        await click("Resume · Day 11");
      };
      await open();
      await click(/Borrow the king’s fire/);
      await click("Bell council");
      const modal = page.getByRole("dialog", { name: "The buried bell" });
      await expect(modal).toContainText("Choose one reward");
      await click(/Recruit Seraph/);
      await expect(modal).toContainText("Seraph guards the caravan");
      await click("Close bell council");
      await page.reload();
      await open();
      await click("Bell council");
      await expect(modal).toContainText("Seraph guards the caravan");
      await expect(modal).toContainText("Borrowed fire · 3 battles left");
      await expect(modal).toContainText("Flames 1/3");
      expect(
        await modal.evaluate((e) => e.scrollWidth - e.clientWidth),
      ).toBeLessThan(2);
      await page.screenshot({
        path: ".cache/blackwood-" + width + ".jpg",
        animations: "disabled",
      });
      await click(/Middle Pass · Bell/);
      await expect(modal).toBeHidden();
      await expect(
        page.locator('.mapPlace[data-site="23"] .mapName'),
      ).toHaveText("Buried bell");
      await expect(page.locator('.mapPlace[data-site="23"]')).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await page.screenshot({
        path: ".cache/blackwood-map-" + width + ".jpg",
        animations: "disabled",
      });
      await click("Knights");
      await expect(page.locator(".rosterList")).toContainText("Seraph");
      expect(errors).toEqual([]);
    },
  );
for (const siege of [false, true])
  test(
    "Grand Blackwood keeps the ending after reload at " +
      (siege ? "Briar Hold" : "the bell"),
    async ({ page }) => {
      test.setTimeout(80000);
      const w = startWorld(1, false, false, undefined, "", 2, true),
        book = emptyBook();
      book.last = 1;
      book.games[1] = w;
      w.day = 29;
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.setDefaultTimeout(8000);
      w.seenScenes = [0, 1, 2];
      const b = w.bells!,
        p = w.sides[0];
      p.seals = [...b.verses];
      if (siege) {
        p.position = w.map[26].links[0];
        p.moves = 6;
        p.seen = w.map.map((_, i) => i);
        p.wins = 12;
        b.rescued = [10, 27];
        for (const v of w.map) if (production[v.kind]) v.owner = 0;
      } else {
        p.position = b.source;
        p.seals.push(b.source);
        w.map[b.source].next = 35;
        for (const i of b.shrines) b.fires[i] = "dawn";
      }
      p.save.xp.fill(xpAtLevel(p.save, 50));
      p.save.gear = p.save.team.flatMap((owner) =>
        [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
          ...makeGear(slot, set, 6, 5, weaponFor(owner)),
          owner,
          plus: 16,
        })),
      );
      await seedWorld(page, book);
      const click = (label: string) => button(page, label).click();
      await click("Kingdoms");
      await click("Resume · Day 29");
      if (siege) {
        await click("Find enemy capital");
        await click("Begin siege");
        await playOut(page);
        await expect(page.locator(".result")).toContainText(
          "Survivors restore 24% HP",
        );
        await click("Face the defending army");
      } else await click("Fight the king’s echo");
      await playOut(page);
      await click("End campaign");
      await expect(
        page.getByRole("dialog", { name: "Campaign story" }),
      ).toContainText(
        siege ? "A lantern in every window" : "The name left in the bell",
      );
      await page.screenshot({
        path: siege
          ? ".cache/blackwood-coalition.jpg"
          : ".cache/blackwood-ending.jpg",
        animations: "disabled",
      });
      await click("Skip story");
      await expect(page.locator(".warEnd")).toContainText(
        siege ? "The survivors took Briar Hold" : "The bell is broken",
      );
      await page.reload();
      await click("Kingdoms");
      await expect(page.locator(".honours")).toContainText(
        siege ? "Voice of the living" : "Bell breaker",
      );
      expect(errors).toEqual([]);
    },
  );

test("Grand Blackwood saves a caravan mid-journey and shelters it on return", async ({
  page,
}) => {
  const w = startWorld(1, false, false, undefined, "", 2, true),
    book = emptyBook();
  book.last = 1;
  book.games[1] = w;
  w.sides[0].position = 27;
  w.sides[0].moves = 6;
  w.map[27].owner = 0;
  w.seenScenes = [0, 1, 2];
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await seedWorld(page, book);
  const click = (label: string | RegExp) =>
    button(page, label).click({ timeout: 6000 });
  const resume = async () => {
    await click("Kingdoms");
    await click("Resume · Day 1");
  };
  await resume();
  await click(/Escort families/);
  await page.reload();
  await resume();
  await expect(button(page, "Bell council")).toContainText(
    "Escort · Lower Reach",
  );
  await click("Show Briarwatch");
  await click(/^March here/);
  await expect(button(page, "Bell council")).not.toContainText(
    "Escort · Lower Reach",
    { timeout: 6000 },
  );
  await click("Bell council");
  await expect(
    page.getByRole("dialog", { name: "The buried bell" }),
  ).toContainText("Families 1/2");
  expect(errors).toEqual([]);
});

for (const width of [390, 1366])
  test(
    "Frozen Pass forecasts the crossings, opens the pass and loads the same order at " +
      width,
    async ({ page }) => {
      const w = startWorld(2, false, false, undefined, "", 2, true),
        book = emptyBook();
      w.seenScenes = [0, 1, 2];
      w.sides[0].wood = 10;
      w.sides[0].stone = 9;
      book.last = 2;
      book.games[2] = w;
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width, height: 844 });
      page.setDefaultTimeout(7500);
      await seedWorld(page, book);
      const click = (label: string | RegExp) => button(page, label).click();
      const open = async () => {
        await click("Kingdoms");
        await click("Resume · Day 1");
        await click("Pass forecast");
      };
      await open();
      const modal = page.getByRole("dialog", { name: "The last crossing" });
      await expect(modal.getByLabel("Southwatch day 1 closed")).toBeVisible();
      await expect(modal.getByLabel("Abbey day 4 closed")).toBeVisible();
      await expect(modal.getByLabel("Southwatch day 7 open")).toBeVisible();
      expect(
        await modal.evaluate((e) => e.scrollWidth - e.clientWidth),
      ).toBeLessThan(2);
      await page.screenshot({
        path: ".cache/forecast-" + width + ".jpg",
        animations: "disabled",
      });
      await modal
        .getByRole("button", { name: "Southwatch", exact: true })
        .click();
      await expect(page.locator(".destination")).toContainText("Reopens day 4");
      await expect(
        page.locator(".destination .royalAction").last(),
      ).toBeDisabled();
      await page.screenshot({
        path: ".cache/ice-map-" + width + ".jpg",
        animations: "disabled",
      });
      await page.locator(".destination .iceEngineers").click();
      await expect(page.locator(".destination")).toContainText("Closes day 3");
      await page.reload();
      await open();
      await expect(modal.getByLabel("Southwatch day 1 open")).toBeVisible();
      await expect(modal.getByLabel("Southwatch day 3 closed")).toBeVisible();
      await expect(modal.locator(".iceEngineers")).toHaveCount(0);
      expect(errors).toEqual([]);
    },
  );
for (const width of [390, 1366])
  test(
    "Frozen Pass burns a siege camp once and remembers the watch at " + width,
    async ({ page }) => {
      const w = startWorld(2, true, false, undefined, "", 2, true),
        book = emptyBook();
      w.day = 5;
      w.seenScenes = [0, 1, 2];
      w.sides[0].seals = [...w.winter!.lanes[0].beacons];
      w.sides[0].wood = 12;
      w.map[19].owner = 1;
      w.winter!.camps = { 19: 4 };
      book.last = 2;
      book.games[2] = w;
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width, height: 844 });
      await seedWorld(page, book);
      const open = async () => {
        for (const text of ["Kingdoms", "Resume · Day 5", "Pass forecast"])
          await button(page, text).click();
      };
      await open();
      const panel = page.getByRole("region", { name: "Firekeepers" });
      const modal = page.locator(".winterBook");
      await expect(
        panel.getByRole("button", { name: /Supply the siege/ }),
      ).toBeEnabled();
      await panel.scrollIntoViewIfNeeded();
      expect(
        await modal.evaluate((e) => e.scrollWidth - e.clientWidth),
      ).toBeLessThan(2);
      await page.screenshot({
        path: ".cache/fire-watch-" + width + ".jpg",
        animations: "disabled",
      });
      await button(page, /Burn engines at/).click();
      await expect(panel).toContainText("Next signal · Day 9");
      await expect(panel.getByRole("button")).toHaveCount(0);
      await page.reload();
      await open();
      await expect(panel).toContainText("Burned siege engines");
      await expect(panel).toContainText("Siege camp · Day 8");
      await expect(modal.locator(".winterThreat")).toContainText(
        "Siege camp · Day 8",
      );
      expect(errors).toEqual([]);
    },
  );
test("Frozen Pass forecasts the storm, shows field health and updates the attack window", async ({
  page,
}) => {
  const w = startWorld(2, false, false, undefined, "", 2, true),
    book = emptyBook(),
    p = w.sides[0];
  w.day = 53;
  w.seenScenes = [0, 1, 2];
  p.wood = 12;
  p.seals = [...w.winter!.lanes[0].beacons];
  p.fieldHealth = { [p.save.team[0]]: 0.45 };
  w.winter!.cracks = [1, 0];
  book.games[2] = w;
  book.last = 2;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 53").click();
  await expect(page.getByLabel("Your field health")).toBeVisible();
  await button(page, "Pass forecast").click();
  const forecast = page.locator(".winterBook");
  await expect(
    forecast.getByLabel("Winter Throne day 53 protected"),
  ).toBeVisible();
  await expect(
    forecast.getByLabel("Winter Throne day 57 exposed"),
  ).toBeVisible();
  await expect(forecast.locator(".deepFreeze")).toContainText("Day 57");
  await expect(
    forecast.getByRole("meter", { name: "Frosthaven defender HP" }),
  ).toHaveAttribute("aria-valuenow", "75");
  await button(page, /Supply the siege/).click();
  await expect(
    forecast.getByLabel("Winter Throne day 53 exposed"),
  ).toBeVisible();
  await expect(forecast.getByLabel("Abbey day 53 closed")).toBeVisible();
  await expect(forecast.locator(".fireWatch")).toContainText("through day 56");
});
test("Frozen Pass sends sleds, recruits a guide and records an Exodus without besieging the Queen", async ({
  page,
}) => {
  const w = startWorld(2, false, false, undefined, "", 2, true),
    book = emptyBook(),
    p = w.sides[0];
  w.day = 7;
  w.seenScenes = [0, 1, 2];
  book.last = 2;
  book.games[2] = w;
  const lanes = w.winter!.lanes;
  w.clearedSites = {};
  for (const lane of lanes) {
    p.seals.push(...lane.beacons);
    w.map[lane.village].owner = 0;
    w.clearedSites[lane.bridge] = 3;
  }
  lanes[0].stage = 3;
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await seedWorld(page, book);
  page.setDefaultTimeout(10000);
  const click = (label: string | RegExp) => button(page, label).click();
  await click("Kingdoms");
  await click("Resume · Day 7");
  await click("Pass forecast");
  await click(/Recruit Brynja/);
  await expect(page.locator(".winterGuides")).toContainText(
    "Brynja has joined",
  );
  await click(/Send sleds from Lower Ridge/);
  await click("Close forecast");
  await click("End turn");
  await expect(page.locator(".warTime")).toContainText("Day 8");
  await click("Pass forecast");
  await expect(page.locator(".iceRoutes")).toContainText("Across the river");
  await click("Close forecast");
  await click("End turn");
  await expect(
    page.getByRole("dialog", { name: "Campaign story" }),
  ).toContainText("The red lantern comes home");
  await page.screenshot({ path: ".cache/exodus.jpg", animations: "disabled" });
  await click("Skip story");
  await expect(page.locator(".warEnd")).toContainText(
    "Both valleys reached Frosthaven",
  );
  await page.reload();
  await click("Kingdoms");
  await expect(page.locator(".honours")).toContainText("Keeper of the pass");
  expect(errors).toEqual([]);
});
test("Frozen Pass opens the two-part siege at thaw and records Winterbreaker", async ({
  page,
}) => {
  test.setTimeout(80000);
  const w = startWorld(2, false, false, undefined, "", 2, true),
    book = emptyBook(),
    p = w.sides[0];
  w.day = 7;
  w.seenScenes = [0, 1, 2];
  book.last = 2;
  book.games[2] = w;
  p.position = w.map[26].links[0];
  p.moves = 6;
  p.wins = 18;
  p.wood = 6;
  p.seen = w.map.map((_, i) => i);
  p.seals = w.winter!.lanes[0].beacons.slice();
  for (const v of w.map) if (production[v.kind]) v.owner = 0;
  p.save.xp.fill(xpAtLevel(p.save, 50));
  p.save.gear = p.save.team.flatMap((owner) =>
    [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
      ...makeGear(slot, set, 6, 5, weaponFor(owner)),
      owner,
      plus: 16,
    })),
  );
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await seedWorld(page, book);
  page.setDefaultTimeout(9000);
  const click = (label: string | RegExp) => button(page, label).click();
  await click("Kingdoms");
  await click("Resume · Day 7");
  await click("Pass forecast");
  await click(/Supply the siege/);
  await expect(page.locator(".fireWatch")).toContainText("through day 8");
  await click("Close forecast");
  await click("Find enemy capital");
  await expect(page.locator(".siegeChoice")).toContainText(
    "Firekeepers restore 35%",
  );
  await click("Begin siege");
  await playOut(page);
  await expect(page.locator(".result")).toContainText(
    "Firekeepers restore 35%",
  );
  await click("Face the defending army");
  await playOut(page);
  await click("End campaign");
  await expect(
    page.getByRole("dialog", { name: "Campaign story" }),
  ).toContainText("The shutters of Winter Throne");
  await click("Skip story");
  await expect(page.locator(".warEnd")).toContainText("Winter Throne fell");
  await page.reload();
  await click("Kingdoms");
  await expect(page.locator(".honours")).toContainText("Winterbreaker");
  expect(errors).toEqual([]);
});
test("Frozen Pass starts a new Grand campaign from the campaign book", async ({
  page,
}) => {
  await page.goto("/");
  const click = (label: string) => button(page, label).click();
  await click("Kingdoms");
  await page.locator(".paintedRealms button").nth(2).click();
  await click("Customize");
  await page.getByLabel("Map size").selectOption("grand");
  await click("Raise the banner");
  await click("Skip story");
  await expect(page.locator(".country[data-terrain=ready]")).toBeVisible();
  await click("Pass forecast");
  await expect(page.getByLabel("Southwatch day 1 closed")).toBeVisible();
});
for (const width of [390, 1366])
  test(
    "Weekly castle recall confirms, returns and survives reload at " + width,
    async ({ page }) => {
      const w = startWorld(0),
        book = emptyBook();
      w.seenScenes = [0, 1, 2];
      w.sides[0].position = 19;
      w.sides[0].moves = 0;
      book.last = 0;
      book.games[0] = w;
      await page.setViewportSize({ width, height: 844 });
      await seedWorld(page, book);
      const click = (name: string | RegExp) => button(page, name).click();
      const open = async () => {
        await click("Kingdoms");
        await click("Resume · Day 1");
      };
      await open();
      await click(/Castle recall/);
      await click("Cancel");
      await click(/Castle recall/);
      await click("Teleport");
      const dock = page.locator(".turnDock");
      await expect(dock).toContainText("Ready day 8");
      await expect(dock).toContainText("0 MP");
      await expect(dock.locator(".castleRecall")).toBeDisabled();
      await expect(button(page, "End turn")).toBeEnabled();
      await dock.screenshot({ path: ".cache/recall-" + width + ".jpg" });
      await page.reload();
      await open();
      await expect(dock).toContainText("Ready day 8");
    },
  );
test("End turn forces a neighboring hostile company into a field battle", async ({
  page,
}) => {
  test.setTimeout(60000);
  const w = startWorld(2, false, false, undefined, "", 2, true),
    book = emptyBook();
  w.seenScenes = [0, 1, 2];
  w.sides[0].position = 13978;
  w.sides[1].position = 13768;
  w.sides[1].save.xp.fill(100000);
  book.last = 2;
  book.games[2] = w;
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  await button(page, "End turn").click();
  await expect(page.locator(".arena")).toBeVisible({ timeout: 10000 });
  await playOut(page);
  await expect(page.locator(".result")).toContainText("Hold the line");
  await expect(page.locator(".result")).toContainText("−50% MP · −50% HP");
  await button(page, "Return to map").click();
  await expect(page.locator(".warTime")).toContainText("Day 2");
  const dock = page.locator(".turnDock");
  await expect(dock).toContainText("125 MP");
  await expect(dock.locator(".woundSpeed")).toBeVisible();
  await expect(dock.locator(".woundSpeed")).toHaveText("−50% · 3d");
  await dock.screenshot({ path: ".cache/wounded.jpg" });
  await page.reload();
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 2").click();
  await expect(dock).toContainText("125 MP");
  await expect(dock.locator(".woundSpeed")).toHaveText("−50% · 3d");
  expect(errors).toEqual([]);
});
for (const width of [390, 1366])
  test(
    "Emerald Court negotiates, rides a living road, saves the pledge and regrows a cut road at " +
      width,
    async ({ page }) => {
      const w = startWorld(3, false, false, undefined, "", 2, true),
        book = emptyBook(),
        p = w.sides[0],
        e = w.emerald!;
      w.day = 8;
      w.seenScenes = [0, 1, 2];
      book.last = 3;
      book.games[3] = w;
      p.position = 9;
      p.wood = 30;
      p.stone = 10;
      p.save.gold = 800;
      const r = e.roads[0];
      w.map[9].owner = 0;
      w.map[r.spring].next = 15;
      p.seals.push(r.spring);
      w.map[29].owner = 1;
      e.roads[1].oath = "Pledged";
      e.roads[1].until = 10;
      p.seals.push(e.roads[1].spring);
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      await page.setViewportSize({ width, height: 844 });
      page.setDefaultTimeout(7500);
      await seedWorld(page, book);
      const click = (label: string | RegExp) => button(page, label).click();
      const open = async () => {
        await click("Kingdoms");
        await click("Resume · Day 8");
        await click("Living roads");
      };
      await open();
      const dialog = page.getByRole("dialog", { name: "The exiled houses" });
      await expect(dialog).toContainText("Defects on day 10");
      await dialog
        .getByRole("button", { name: "Shelter · 400 gold + 6 wood" })
        .click();
      await expect(dialog).toContainText("In Starfall");
      await dialog.getByRole("button", { name: "Pledge · 8 wood" }).click();
      await expect(dialog).toContainText("Pledged · 50 MP");
      await dialog.getByRole("button", { name: /Vaelis/ }).click();
      await expect(dialog).toContainText("Vaelis joins you");
      expect(
        await dialog.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThan(2);
      await dialog.getByRole("button", { name: "Find Hart Spring" }).click();
      await expect(page.locator(".mapStatus")).toContainText(
        "Living road · 50 today",
      );
      await expect(page.locator(".livingLine")).toHaveCount(1);
      await click("Confirm");
      await expect(page.locator(".standardBearer").first()).toHaveAttribute(
        "data-location",
        String(r.spring),
      );
      await expect(page.locator(".turnDock")).toContainText("200 MP");
      await page.reload();
      await open();
      await expect(dialog).toContainText("In Starfall");
      await expect(dialog).toContainText("Vaelis joins you");
      await dialog
        .getByRole("button", { name: "Break pledge and cut road" })
        .click();
      await expect(dialog).toContainText("Road cut");
      await dialog.getByRole("button", { name: /Regrow/ }).click();
      await expect(dialog).toContainText("Need 2 more wood");
      await dialog.getByRole("button", { name: "Return to map" }).click();
      await expect(dialog).not.toBeVisible();
      expect(errors).toEqual([]);
    },
  );
test("Emerald Court holds the oak for three dawns and records Concord", async ({
  page,
}) => {
  const w = startWorld(3, false, false, undefined, "", 2, true),
    book = emptyBook(),
    p = w.sides[0],
    e = w.emerald!;
  w.seenScenes = [0, 1, 2];
  book.last = 3;
  book.games[3] = w;
  w.day = 8;
  p.position = e.tree;
  p.wood = 16;
  p.seals = [e.tree, ...e.roads.map((r) => r.spring)];
  for (const i of [9, 29, 33]) w.map[i].owner = 0;
  for (const r of e.roads) r.oath = "Pledged";
  e.decree = { house: 2, until: 11 };
  await seedWorld(page, book);
  page.setDefaultTimeout(9000);
  const click = (label: string | RegExp) => button(page, label).click();
  await click("Kingdoms");
  await click("Resume · Day 8");
  await click("Living roads");
  const dialog = page.getByRole("dialog", { name: "The exiled houses" });
  await dialog.getByRole("button", { name: "Reopen · 5 wood" }).click();
  await expect(dialog).not.toContainText("Sealed until");
  await dialog.getByRole("button", { name: "Call the council" }).click();
  await expect(dialog).toContainText("Council meets on day 11");
  await click("Close living roads");
  await click("End turn");
  await expect(page.locator(".warTime")).toContainText("Day 9");
  await page.reload();
  await click("Kingdoms");
  await click("Resume · Day 9");
  await expect(page.locator(".groveTrigger")).toContainText(
    "Hold the oak until day 11",
  );
  await click("End turn");
  await expect(page.locator(".warTime")).toContainText("Day 10");
  await click("End turn");
  await expect(
    page.getByRole("dialog", { name: "Campaign story" }),
  ).toContainText("The fourth bench");
  await click("Skip story");
  await expect(page.locator(".warEnd")).toContainText("made peace");
  await page.reload();
  await click("Kingdoms");
  await expect(page.locator(".honours")).toContainText("Voice of the houses");
});

test("Emerald Court opens Lethwyn after cutting the Moth road and one other", async ({
  page,
}) => {
  test.setTimeout(80000);
  const w = startWorld(3, false, false, undefined, "", 2, true),
    book = emptyBook(),
    p = w.sides[0];
  w.day = 7;
  w.seenScenes = [0, 1, 2];
  book.last = 3;
  book.games[3] = w;
  p.position = w.map[26].links[0];
  p.moves = 6;
  p.wins = 19;
  p.seen = w.map.map((_, i) => i);
  p.seals = w.emerald!.roads.map((r) => r.spring);
  w.emerald!.roads[0].oath = "Cut";
  w.emerald!.roads[2].oath = "Cut";
  for (const v of w.map) if (production[v.kind]) v.owner = 0;
  p.save.xp.fill(xpAtLevel(p.save, 50));
  p.save.gear = p.save.team.flatMap((owner) =>
    [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
      ...makeGear(slot, set, 6, 5, weaponFor(owner)),
      owner,
      plus: 16,
    })),
  );
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await seedWorld(page, book);
  page.setDefaultTimeout(9000);
  const click = (label: string | RegExp) => button(page, label).click();
  await click("Kingdoms");
  await click("Resume · Day 7");
  await click("Find enemy capital");
  await click("Begin siege");
  await playOut(page);
  await click("Face the defending army");
  await playOut(page);
  await click("End campaign");
  await expect(
    page.getByRole("dialog", { name: "Campaign story" }),
  ).toContainText("The long road home");
  await click("Skip story");
  await expect(page.locator(".warEnd")).toContainText("Lethwyn Palace fell");
  await page.reload();
  await click("Kingdoms");
  await expect(page.locator(".honours")).toContainText("Thornbreaker");
  expect(errors).toEqual([]);
});
function karthGame() {
  const book = emptyBook(),
    w = startWorld(4, false, false, undefined, "", 2, true);
  book.last = 4;
  book.games[4] = w;
  w.day = 8;
  w.seenScenes = [0, 1, 2];
  return { book, w, k: w.karth!, p: w.sides[0] };
}
for (const width of [390, 1366])
  test(
    "Karth Deep descends from Copperhall and saves supply orders and MP at " +
      width,
    async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width, height: 844 });
      page.setDefaultTimeout(7500);
      const click = (label: string) => button(page, label).click();
      await page.goto("/");
      await click("Kingdoms");
      if (width === 390) await page.emulateMedia({ reducedMotion: "reduce" });
      await page.locator(".paintedRealms button").nth(4).click();
      await click("Customize");
      await page.getByLabel("Map size").selectOption("grand");
      await click("Raise the banner");
      await expect(
        page.getByRole("dialog", { name: "Campaign story" }),
      ).toContainText("The knocking shift");
      await click("Skip story");
      await click("Deep rails");
      const modal = page.getByRole("dialog", { name: "Deep rails" });
      await expect(modal.locator(".railStop")).toHaveCount(21);
      expect(await modal.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(
        true,
      );
      await click("Supply the forges");
      await click("Descend at Copperhall");
      await click("Engineers’ hall");
      await expect(button(page, "Clear guards on the way")).toBeDisabled();
      await click("Crown ore chute");
      await click("Travel · 40 MP");
      await expect(page.locator(".railPurse")).toContainText("210 MP");
      await expect(page.locator(".railPurse")).toContainText("20 ore");
      await page.reload();
      await click("Kingdoms");
      await click("Resume · Day 1");
      await expect(page.locator(".railStop[data-here=true]")).toHaveAttribute(
        "data-station",
        "8",
      );
      await expect(button(page, "Supply the forges")).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await click("Crown switch");
      await expect(button(page, "Challenge · 40 MP")).toBeEnabled();
      await click("Return to entrance");
      await expect(page.locator(".warTime")).toContainText("Day 1");
      expect(errors).toEqual([]);
    },
  );

test("Karth Deep wins a real junction battle, barricades the track and recruits a champion", async ({
  page,
}) => {
  test.setTimeout(60000);
  page.setDefaultTimeout(9000);
  const { book, w, p } = karthGame();
  w.karth!.traffic = [{ line: 1, node: 8, troops: false }];
  p.save.xp.fill(xpAtLevel(p.save, 40));
  w.depths = { cleared: [3, 17], seen: [3, 17] };
  await seedWorld(page, book);
  const click = (label: string | RegExp) => button(page, label).click();
  await click("Kingdoms");
  await click("Resume · Day 8");
  await click("Deep rails");
  await click("Descend at Copperhall");
  await click("Crown switch");
  await click("Challenge · 80 MP");
  await playOut(page);
  await click("Return underground");
  await click("Barricade · 6 ore");
  await expect(page.locator(".railDetails")).toContainText("Barricaded");
  await click(/Recruit Ormund/);
  await expect(button(page, /Recruit Brynja/)).toHaveCount(0);
  await click("Return to entrance");
  await click("End turn");
  await expect(page.locator(".turnBanner")).toContainText(
    "Crown cart diverted · +8 ore",
  );
  await expect(page.locator(".warTime")).toContainText("Day 9");
  await page.reload();
  await click("Kingdoms");
  await click("Resume · Day 9");
  await click("Deep rails");
  await click("Crown switch");
  await expect(page.locator(".railDetails")).toContainText("Barricaded");
});

test("Karth Deep calls a strike and frees the First Smith after a reload", async ({
  page,
}) => {
  const { book, w, p, k } = karthGame();
  page.setDefaultTimeout(9000);
  w.depths = {
    cleared: [...halls, ...junctions],
    seen: [...halls, ...junctions],
  };
  k.chains = quota.chains;
  k.intercepted = 3;
  k.traffic = [];
  p.seals = k.lifts.slice(3);
  w.map[k.lifts[3]].owner = 0;
  await seedWorld(page, book);
  const click = (s: string) => button(page, s).click();
  await click("Kingdoms");
  await click("Resume · Day 8");
  await click("Deep rails");
  await click("Call the strike");
  await expect(button(page, "Hold until day 11")).toBeDisabled();
  await click("Close deep rails");
  await click("End turn");
  await expect(page.locator(".warTime")).toContainText("Day 9");
  await page.reload();
  await click("Kingdoms");
  await click("Resume · Day 9");
  await expect(page.locator(".railTrigger")).toContainText(
    "Hold the strike · Day 11",
  );
  await click("End turn");
  await expect(page.locator(".warTime")).toContainText("Day 10");
  await click("End turn");
  await expect(
    page.getByRole("dialog", { name: "Campaign story" }),
  ).toContainText("The first rest day");
  await click("Skip story");
  await expect(page.locator(".warEnd")).toContainText(
    "Durgrim freed the First Smith",
  );
  await page.reload();
  await click("Kingdoms");
  await expect(page.locator(".honours")).toContainText("Voice of the forge");
});

test("Karth Deep casts a cannon, breaks the gate and records the siege ending", async ({
  page,
}) => {
  test.setTimeout(80000);
  page.setDefaultTimeout(9000);
  const { book, w, p, k } = karthGame();
  w.depths = { cleared: [...forges, foundry], seen: [...forges, foundry] };
  k.bronze = quota.bronze;
  p.save.ore = 30;
  p.seals = k.lifts.slice(3);
  p.wins = 20;
  p.position = w.map[26].links[0];
  p.moves = 6;
  p.seen = w.map.map((_, i) => i);
  for (const v of w.map) if (production[v.kind]) v.owner = 0;
  p.save.xp.fill(xpAtLevel(p.save, 50));
  p.save.gear = p.save.team.flatMap((owner) =>
    [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
      ...makeGear(slot, set, 6, 5, weaponFor(owner)),
      owner,
      plus: 16,
    })),
  );
  await seedWorld(page, book);
  const click = (s: string) => button(page, s).click();
  await click("Kingdoms");
  await click("Resume · Day 8");
  await click("Deep rails");
  await click("Cast cannon · 30 ore");
  await expect(page.locator(".railPurse")).toContainText("0 ore");
  await click("March on Durgrim’s Keep");
  await expect(page.locator(".destination")).toContainText("190 gate damage");
  await click("Begin siege");
  await playOut(page);
  await expect(page.locator(".result")).toContainText("Forge medics");
  await click("Face the defending army");
  await playOut(page);
  await click("End campaign");
  await expect(
    page.getByRole("dialog", { name: "Campaign story" }),
  ).toContainText("One last hammer blow");
  await click("Skip story");
  await expect(page.locator(".warEnd")).toContainText("The guild cannon broke");
  await page.reload();
  await click("Kingdoms");
  await expect(page.locator(".honours")).toContainText("Mountainbreaker");
});

function cinderGame() {
  const book = emptyBook(),
    w = startWorld(5, false, false, undefined, "", 2, true);
  book.last = 5;
  book.games[5] = w;
  w.day = 8;
  w.seenScenes = [0, 1, 2];
  return { book, w, c: w.cinder!, p: w.sides[0] };
}
for (const width of [390, 1366])
  test(
    "Cinder Throne tracks two roaming dragons and trade at " + width,
    async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width, height: 844 });
      page.setDefaultTimeout(7500);
      const click = (s: string) => button(page, s).click();
      await page.goto("/");
      await click("Kingdoms");
      await page.locator(".paintedRealms button").nth(5).click();
      await click("Customize");
      await page.getByLabel("Map size").selectOption("grand");
      await click("Raise the banner");
      await expect(
        page.getByRole("dialog", { name: "Campaign story" }),
      ).toContainText("The taste of ash");
      await click("Skip story");
      await expect(
        page.locator(".atlasStage canvas[data-terrain=ready]"),
      ).toBeVisible({ timeout: 11000 });
      await expect(page.locator(".drakeMark")).toHaveCount(2);
      await click("Dragon bonds");
      const modal = page.getByRole("dialog", { name: "Dragon bonds" });
      await expect(modal).toContainText("Ivory Tusk under ash");
      await expect(modal.locator(".ashDue")).toHaveText([
        "Full on day 163",
        "Full on day 85",
      ]);
      await expect(modal.locator(".ashOutlook")).toHaveCount(3);
      await expect(modal.locator(".ashOutlook").first()).toContainText(
        "8 wood",
      );
      await expect(modal).toContainText("Day 6 → North Cross");
      expect(await modal.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(
        true,
      );
      if (process.env.ASH_REVIEW)
        await page.screenshot({
          path: ".cache/ash-menu" + width + ".jpg",
          animations: "disabled",
        });
      await modal.getByRole("button", { name: "Victory" }).click();
      await expect(
        modal.getByText("The siege", { exact: true }),
      ).toBeInViewport();
      if (process.env.ASH_REVIEW)
        await page.screenshot({
          path: ".cache/ash-win" + width + ".jpg",
          animations: "disabled",
        });
      await click("Upper Bank · 5d");
      await expect(modal).not.toBeVisible();
      await expect(page.locator(".destination")).toContainText("Sarra");
      if (process.env.ASH_REVIEW)
        await page.screenshot({
          path: ".cache/ash-map" + width + ".jpg",
          animations: "disabled",
        });
      await click("Dragon bonds");
      await click("Day 6 → North Cross");
      await expect(page.locator(".destination")).toContainText("North Cross");
      expect(errors).toEqual([]);
    },
  );
for (const width of [390, 1366])
  test(
    "Cinder Throne scouts the Bell House before the rally at " + width,
    async ({ page }, info) => {
      const { book, w, c, p } = cinderGame();
      await page.setViewportSize({ width, height: 844 });
      p.position = clans[0].at;
      c.voices = clanVoices - 8;
      c.sworn = [0, 1, 2];
      c.bonds = [{ fate: "Freed" }, { fate: "Freed" }];
      for (const id of [belfry, clans[0].at, clans[1].at]) w.map[id].owner = 0;
      w.map[clans[2].at].owner = 1;
      const board = navigation(w, 0).board;
      w.sides[1].position = board.ids[board.at(belfry) + 1];
      await seedWorld(page, book);
      await button(page, "Kingdoms").click();
      await button(page, "Resume · Day 8").click();
      const open = button(page, "Dragon bonds");
      await expect(open).toContainText("Enemy near Bell House");
      await open.click();
      const watch = page.getByRole("region", { name: "Chorus defenses" });
      await expect(watch).toContainText("Both remaining halls must stand");
      await expect(watch).toContainText("on guard");
      await expect(watch).toContainText("Take control");
      const bell = watch.getByRole("button", { name: /Bell House/ });
      await expect(bell).toContainText("nearby");
      await expect(bell).toContainText("No company");
      expect(
        await watch.evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
      await page.screenshot({
        path: info.outputPath("watch.jpg"),
        animations: "disabled",
      });
      await bell.click();
      await expect(watch).not.toBeVisible();
      await expect(page.locator(".destination")).toContainText("Bell House");
    },
  );
test("Cinder Throne holds a lure across reload and hunts the black drake", async ({
  page,
}) => {
  test.setTimeout(80000);
  page.setDefaultTimeout(9000);
  const { book, w, p } = cinderGame();
  p.position = 11;
  w.map[11].owner = 0;
  p.wood = 14;
  p.save.xp.fill(xpAtLevel(p.save, 50));
  p.save.gear = p.save.team.flatMap((owner) =>
    [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
      ...makeGear(slot, set, 6, 5, weaponFor(owner)),
      owner,
      plus: 16,
    })),
  );
  await seedWorld(page, book);
  const click = (s: string) => button(page, s).click();
  await click("Kingdoms");
  await click("Resume · Day 8");
  await click("Dragon bonds");
  const beforePledge = await page.locator(".ashDue").first().innerText();
  await page
    .locator(".ashBook")
    .getByRole("button", { name: "Pledge · 8 wood" })
    .click();
  await expect(page.locator(".ashDue").first()).not.toHaveText(beforePledge);
  await expect(
    page.locator(".ashHalls section").first().locator(".ashOutlook"),
  ).toHaveCount(0);
  await page
    .locator(".ashDrake.wing1")
    .getByRole("button", { name: "Ivory Tusk · 6 wood" })
    .click();
  await expect(page.locator(".ashBook")).toContainText("0 wood");
  await page.reload();
  await click("Kingdoms");
  await click("Resume · Day 8");
  await click("Dragon bonds");
  await expect(page.locator(".ashDrake.wing1")).toContainText("Lured");
  await page
    .locator(".ashBook")
    .getByRole("button", { name: "Hunt Orruk" })
    .click();
  await playOut(page);
  await expect(page.locator(".result")).toContainText("Orruk");
  await click("Return to map");
  await click("Dragon bonds");
  await expect(page.locator(".ashDrake.wing1")).toContainText("Slain");
  await page.locator(".ashRecruit button").filter({ hasText: "Rhaz" }).click();
  await expect(page.locator(".ashRecruit")).toHaveCount(0);
});
test("Cinder Throne frees both drakes and rings the bells through a storm", async ({
  page,
}) => {
  const { book, w, c, p } = cinderGame();
  p.position = 11;
  c.voices = clanVoices;
  c.sworn = [0, 1, 2];
  p.wood = 12;
  w.seenScenes = [0];
  for (const id of [...clans.map((h) => h.at), belfry]) w.map[id].owner = 0;
  await seedWorld(page, book);
  page.setDefaultTimeout(9000);
  const click = (s: string) => button(page, s).click();
  await click("Kingdoms");
  await click("Resume · Day 8");
  await click("Dragon bonds");
  const modal = page.locator(".ashBook");
  for (const [i, name] of ["Sarra", "Orruk"].entries()) {
    await modal
      .locator(".ashDrake.wing" + i)
      .getByRole("button", { name: "Ivory Tusk · 6 wood" })
      .click();
    await modal.getByRole("button", { name: "Free " + name }).click();
    await expect(
      page.getByRole("dialog", { name: "Campaign story" }),
    ).toContainText(
      i === 0 ? "A borrowed heartbeat" : "The song beneath the ash",
    );
    await click("Skip story");
    await expect(modal).toBeVisible();
  }
  await expect(modal.locator(".wingTrophy .foundMark")).toHaveCount(2);
  if (process.env.ASH_REVIEW)
    await page.screenshot({
      path: ".cache/ash-bells.jpg",
      animations: "disabled",
    });
  await click("Ring the bells");
  await expect(modal).toContainText("Hold until day 11");
  await click("Close dragon bonds");
  await click("End turn");
  await expect(page.locator(".warTime")).toContainText("Day 9");
  await page.reload();
  await click("Kingdoms");
  await click("Resume · Day 9");
  await click("End turn");
  await expect(page.locator(".turnBanner")).toContainText(
    "Trade → Saffron Sail",
  );
  await expect(page.locator(".warTime")).toContainText("Day 10");
  await click("End turn");
  await expect(
    page.getByRole("dialog", { name: "Campaign story" }),
  ).toContainText("The morning chorus");
  await click("Skip story");
  await expect(page.locator(".warEnd")).toContainText("Both drakes flew free");
  await page.reload();
  await click("Kingdoms");
  await expect(page.locator(".honours")).toContainText("Keeper of the bells");
});
test("Cinder Throne breaks the crown without clearing extra lairs", async ({
  page,
}) => {
  test.setTimeout(80000);
  page.setDefaultTimeout(9000);
  const { book, w, p, c } = cinderGame();
  c.bonds = [{ fate: "Slain" }, { fate: "Slain" }];
  c.voices = clanVoices;
  p.wins = 21;
  p.position = w.map[26].links[0];
  p.moves = 6;
  p.seen = w.map.map((_, i) => i);
  for (const v of w.map) if (production[v.kind]) v.owner = 0;
  p.save.xp.fill(xpAtLevel(p.save, 50));
  p.save.gear = p.save.team.flatMap((owner) =>
    [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
      ...makeGear(slot, set, 6, 5, weaponFor(owner)),
      owner,
      plus: 16,
    })),
  );
  await seedWorld(page, book);
  const click = (s: string) => button(page, s).click();
  await click("Kingdoms");
  await click("Resume · Day 8");
  await click("Dragon bonds");
  await click("March on Basalt");
  await click("Begin siege");
  await playOut(page);
  await expect(page.locator(".result")).toContainText("Clan medics");
  await click("Face the defending army");
  await playOut(page);
  await click("End campaign");
  await expect(
    page.getByRole("dialog", { name: "Campaign story" }),
  ).toContainText("The last tooth");
  await click("Skip story");
  await expect(page.locator(".warEnd")).toContainText("broke Mardok");
  await page.reload();
  await click("Kingdoms");
  await expect(page.locator(".honours")).toContainText("Crown of ash");
});
import { recordRetreat } from "../src/kingdom/rally";
for (const valley of [false, true])
  test(
    "Grand previews withdrawal after defeat on the " +
      (valley ? "3D map" : "atlas"),
    async ({ page }) => {
      const w = startWorld(0, false, false, undefined, "River", 2, true);
      const book = emptyBook();
      w.sides[0].position = 72;
      w.map[72].next = 8;
      w.sides[1].position = 9802;
      recordRetreat(w, 0, { allies: 0, remaining: 70 });
      w.day = 2;
      book.games[0] = w;
      await seedWorld(page, book);
      await button(page, "Kingdoms").click();
      await button(page, "Resume · Day 2").click();
      if (valley) {
        await button(page, "Explore in 3D").click();
        await expect(page.locator(".valleyWindow canvas")).toHaveAttribute(
          "data-valley",
          "ready",
          { timeout: 13000 },
        );
      }
      const warning = page.getByLabel("Interception risk");
      await expect(warning).toContainText("Lost day 1 · No support");
      await expect(warning).toContainText("Your home guard");
      await page.screenshot({ path: ".cache/withdraw-" + valley + ".jpg" });
      await button(page, "Preview withdrawal").click();
      await expect(warning).toHaveCount(0);
      await expect(button(page, /Lead army 1/)).toContainText("250 MP");
    },
  );

test("Grand forecasts a visible interception and previews a shorter ride without spending MP", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 2, true);
  const book = emptyBook();
  w.sides[1].position = 9802;
  w.sides[1].save.xp.fill(2000);
  book.games[0] = w;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  const target = page.locator('.mapPlace[data-site="72"]');
  await target.press("Enter");
  const warning = page.getByLabel("Interception risk");
  await expect(warning).toContainText("Outmatched");
  await expect(page.locator(".reachMark")).toHaveCount(1);
  await expect(page.locator(".country[data-terrain=ready]")).toBeVisible();
  await page.screenshot({ path: ".cache/at-risk.jpg" });
  await button(page, "Preview shorter ride").click();
  await expect(warning).toHaveCount(0);
  await expect(button(page, /Lead army 1/)).toContainText("250 MP");
  await page.setViewportSize({ width: 390, height: 844 });
  await target.press("Enter");
  await expect(warning).toBeVisible();
  await page.screenshot({ path: ".cache/at-risk-small.jpg" });
  await warning.getByTitle("Inspect rival company").click();
  await expect(page.getByLabel("Scouting report")).toContainText("Outmatched");
  await expect(button(page, /Lead army 1/)).toContainText("250 MP");
});

test("Grand drills an inactive reserve for gold and keeps the veterans ready after reload", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    p = w.sides[0],
    book = emptyBook();
  p.castleTier = 2;
  p.built = [2];
  p.upgrades = { 2: 2 };
  p.save.xp.fill(xpAtLevel(p.save, 11));
  const recruits = [19, 20, 21, 22];
  p.save.roster.push(...recruits);
  recruits.forEach((id) => (p.save.xp[id] = 0));
  p.companies = [{ id: 1, position: p.position, moves: 2, team: recruits }];
  book.games[0] = w;
  await seedWorld(page, book);
  const resume = async () => {
    await button(page, "Kingdoms").click();
    await button(page, "Resume · Day 1").click();
  };
  await resume();
  await button(page, "Manage armies").click();
  const dialog = page.getByRole("dialog", { name: "Manage armies" });
  await dialog
    .getByRole("button", { name: /Lethiel/ })
    .first()
    .click();
  await expect(dialog.getByLabel("Company drills")).toContainText("Lv 1 → 3");
  await button(page, "Train company · 180 gold").scrollIntoViewIfNeeded();
  await page.screenshot({ path: ".cache/drill-orders.jpg" });
  await button(page, "Train company · 180 gold").click();
  await expect(button(page, /Lead army 1/)).toContainText("250 MP");
  await expect(button(page, /Lead army 2/)).toContainText("0 MP");
  await page.reload();
  await resume();
  await expect(button(page, /Lead army 2/)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(button(page, /Lead army 2/)).toContainText("Drilled");
  await button(page, "Manage armies").click();
  await expect(dialog.getByLabel("Company drills")).toContainText("Lv 3 → 5");
  await expect(dialog.getByLabel("Company drills")).toContainText(
    "instructors return tomorrow",
  );
});

test("Grand rematch shows how much health the rival kept and lets a reserve review the attack", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    [p, r] = w.sides,
    book = emptyBook();
  w.day = 8;
  const at = w.road!.seats[0];
  p.position = w.map[at].links[0];
  w.map[p.position].owner = 0;
  p.seen = w.map.map((_, i) => i);
  r.position = at;
  r.save = structuredClone(p.save);
  r.save.xp.fill(xpAtLevel(r.save, 3));
  const team = [19, 20, 21, 22];
  p.save.roster.push(...team);
  team.forEach((id) => (p.save.xp[id] = xpAtLevel(p.save, 14)));
  p.companies = [
    {
      id: 1,
      position: navigation(w, 0).plan(at)!.steps.at(-3)!,
      moves: 2,
      team,
    },
  ];
  p.retreats = {
    0: {
      at: p.position,
      until: 7,
      squad: p.save.team,
      lost: {
        day: 5,
        against: 0,
        captain: r.save.team[0],
        field: { allies: 1, remaining: 78 },
      },
    },
  };
  book.games[0] = w;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 8").click();
  await page.locator('.mapPlace[data-site="' + at + '"]').press("Enter");
  const report = page.getByLabel("Scouting report");
  await expect(report).toContainText("Outmatched");
  await expect(report).toContainText("Support fell short");
  await expect(report.getByLabel("Previous clash")).toContainText("78% HP");
  const review = report.getByRole("button", { name: /Review Company II/ });
  await expect(review).toContainText("Advantage");
  await review.scrollIntoViewIfNeeded();
  await page.screenshot({ path: ".cache/field-rematch.jpg" });
  await page.setViewportSize({ width: 390, height: 844 });
  await review.scrollIntoViewIfNeeded();
  await page.screenshot({ path: ".cache/field-rematch-small.jpg" });
  await review.click();
  await expect(report).toContainText("Advantage");
  await expect(report.getByLabel("Previous clash")).toHaveCount(0);
  await expect(button(page, /Lead army 2/)).toContainText("250 MP");
  await expect(button(page, /Lead army 1/)).toContainText("250 MP");
});

test("Kingdoms credits the defending army after a 40-round cleric stalemate", async ({
  page,
}) => {
  test.setTimeout(135000);
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    book = emptyBook();
  for (const lord of w.sides) {
    lord.save.team = [3, 6, 11, 21];
    lord.save.roster = [...new Set([...lord.save.roster, ...lord.save.team])];
    lord.save.xp.fill(xpAtLevel(lord.save, 30));
    lord.save.gear = [];
  }
  w.sides[0].position = 19;
  w.pending = { attacker: 1, at: 19, type: "field" };
  book.games[0] = w;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  await playOut(page, 115000);
  const result = page.getByLabel("Battle results");
  await expect(result).toContainText("Victory");
  await expect(result).toContainText("The defenders held for 40 rounds");
  await page.screenshot({ path: ".cache/defense-held.jpg" });
});

test("Grand rescue previews spare gear, deploys to an inactive company and survives a reload", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    p = w.sides[0],
    book = emptyBook();
  w.hall!.freed = true;
  const team = [6, 7, 8, 9];
  p.companies = [{ id: 1, position: p.position, team, moves: 1 }];
  p.save.roster.push(...team);
  p.save.gear = Array.from({ length: 6 }, (_, i) => makeGear(i, 1, 3, 2));
  p.save.xp.fill(xpAtLevel(p.save, 7));
  book.games[0] = w;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  await button(page, "Tavern").click();
  const inn = page.getByRole("dialog", { name: "The Crossed Stags" });
  await inn
    .getByRole("button", { name: "Rescue", exact: true })
    .first()
    .click();
  await button(page, "Deploy knight").click();
  const panel = page.locator(".recruitOrders");
  const name = await panel.getByRole("heading", { level: 2 }).innerText();
  await button(page, "Company II").click();
  await expect(button(page, "Deploy to Company II")).toBeDisabled();
  await panel
    .getByRole("button", { name: /^Replace / })
    .first()
    .click();
  const before = await panel.locator(".recruitStats").textContent();
  await panel.getByLabel("Fit spare gear").check();
  await expect(panel.locator(".recruitStats")).not.toHaveText(before!);
  await expect(panel).toContainText("takes command");
  await page.screenshot({ path: ".cache/rescue-deploy.jpg" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: ".cache/rescue-deploy-small.jpg" });
  await button(page, "Deploy to Company II").click();
  await expect(button(page, /Lead army 2/)).toContainText(name);
  await expect(button(page, /Lead army 2/)).toContainText("125 MP");
  await expect(button(page, /Lead army 1/)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.reload();
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  await button(page, "Chronicle").click();
  await page.locator(".musterBook summary").click();
  await expect(page.locator(".rollEntry")).toContainText(
    name + " · Company II",
  );
  await expect(page.locator(".rollEntry")).toContainText("Prison wagon");
  await expect(page.locator(".rollEntry")).toContainText(
    "Awaiting first battle",
  );
  await page.locator(".musterBook").scrollIntoViewIfNeeded();
  await page.screenshot({ path: ".cache/roll-small.jpg" });
});

test("Grand summon lets Flamus decline a post and deploy later from the muster roll", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    book = emptyBook();
  w.sides[0].save.mythical = 999;
  book.games[0] = w;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  await button(page, "Summon").click();
  await button(page, /Summon ×1\b/).click();
  await button(page, "Deploy knight").click();
  await expect(
    page.getByRole("dialog", { name: "Deploy Flamus" }),
  ).toBeVisible();
  await button(page, "Cancel deployment").click();
  await button(page, "Chronicle").click();
  await page.locator(".musterBook summary").click();
  await expect(page.locator(".rollEntry")).toContainText("Flamus · Reserve");
  await page.screenshot({ path: ".cache/roll-wide.jpg" });
  await button(page, "Deploy Flamus").click();
  await button(page, "Replace Aldric").click();
  await button(page, "Deploy to Company I").click();
  await expect(page.locator(".rollEntry")).toContainText("Flamus · Company I");
  await expect(button(page, /Lead army 1/)).toContainText("Flamus");
});

test("Grand oath knight fights at the wagon and gains a dated record in the Chronicle", async ({
  page,
}) => {
  test.setTimeout(80000);
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    book = emptyBook();
  w.day = 21;
  w.sides[0].wins = 10;
  w.sides[0].save.xp.fill(xpAtLevel(w.sides[0].save, 25));
  refreshHall(w);
  book.games[0] = w;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 21").click();
  await button(page, "Chronicle").click();
  await page.locator(".musterBook summary").click();
  await button(page, /Find the wagon/).click();
  await expect(button(page, "Tavern")).toContainText("Legendary ready");
  await button(page, "Tavern").click();
  await page.locator(".innBoard button.primary:enabled").first().click();
  await button(page, "Deploy knight").click();
  await button(page, "Replace Aldric").click();
  await button(page, "Deploy to Company I").click();
  await button(page, /Fight for/).click();
  await playOut(page);
  await button(page, "Return to map").click();
  await button(page, "Chronicle").click();
  await page.locator(".musterBook summary").click();
  await expect(page.locator(".rollEntry")).toContainText(
    "Day 21 · Legendary oath",
  );
  await expect(page.locator(".rollEntry")).toContainText(
    "First battle · Day 21",
  );
  await expect(page.locator(".rollEntry")).toContainText("1 win in 1 battle");
});

test("Grand ten summons returns to the same reveal after deploying the first knight", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    book = emptyBook();
  const s = w.sides[0].save;
  s.mythical = 999;
  s.shards = 1000;
  book.games[0] = w;
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 1").click();
  await button(page, "Summon").click();
  await button(page, /Summon ×10/).click();
  const cards = page.locator(".oathCard");
  await expect(cards).toHaveCount(10);
  await cards.first().click();
  await page.screenshot({ path: ".cache/roll-ten.jpg" });
  await button(page, "Deploy knight").click();
  await button(page, "Replace Aldric").click();
  await button(page, "Deploy to Company I").click();
  await expect(
    page.getByRole("dialog", { name: "Summoned knight" }),
  ).toContainText("Flamus");
  await expect(button(page, "Deploy knight")).toHaveCount(0);
  await button(page, "Close knight").click();
  await expect(cards).toHaveCount(10);
  await button(page, "Map").click();
  await expect(button(page, /Lead army 1/)).toContainText("Flamus");
});

test("Grand Underkeep opens a public road after a guard battle and keeps it on reload", async ({
  page,
}) => {
  test.setTimeout(80000);
  const book = emptyBook(),
    w = startWorld(0, false, false, undefined, "River", 2, true);
  book.games[0] = w;
  w.sides[0].save.xp.fill(xpAtLevel(w.sides[0].save, 40));
  const click = (label: string | RegExp) => button(page, label).click();
  const visit = async (id: number) => {
    await page.locator("[data-node='" + id + "']").click();
    await click(/Explore · 35/);
  };
  await page.setViewportSize({ width: 1366, height: 768 });
  await seedWorld(page, book);
  await click("Kingdoms");
  await click("Resume · Day 1");
  await click("Enter Underkeep");
  await visit(0);
  await visit(15);
  await visit(16);
  await page.locator("[data-node='17']").click();
  await expect(page.locator(".deepRoom .face")).toHaveCount(4);
  const icon = page.locator("[data-node='17'] svg path").first();
  await expect(icon).toHaveCSS("stroke-dasharray", "none");
  await click("Challenge guards · 35 MP");
  await playOut(page);
  await click("Return underground");
  await visit(18);
  await visit(19);
  await expect(page.locator(".deepMap header")).toContainText("40 MP");
  await click(/Salvage the gears/);
  await click("Go back");
  await click(/Open trade/);
  await click("Confirm trade");
  await page.reload();
  await click("Kingdoms");
  await click("Resume · Day 1");
  await expect(page.locator(".roadPact")).toContainText(
    "Open to both kingdoms",
  );
  await click("Return to entrance");
  await page.locator(".mapPlace[data-site='64']").press("Enter");
  await expect(page.locator(".shaftSign")).toContainText("55 MP");
});
test("Grand Underkeep fits a phone and seals a private crossing", async ({
  page,
}) => {
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    book = emptyBook();
  book.games[0] = w;
  w.depths = {
    cleared: [5, 10, 20, 21, 22, 23, 24],
    seen: [5, 10, 20, 21, 22, 23, 24],
  };
  const click = (label: string | RegExp) => button(page, label).click();
  await seedWorld(page, book);
  await click("Kingdoms");
  await click("Resume · Day 1");
  await click("Enter Underkeep");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("[data-node='23']").click();
  await click("Travel · 75 MP");
  await expect(page.locator(".roadPact")).toContainText("4★ Epic");
  await click(/Salvage the gears/);
  await click("Confirm salvage");
  await expect(page.locator(".roadPact .item")).toContainText("Epic");
  await expect(
    page.locator(".deepMap").evaluate((e) => e.scrollWidth <= e.clientWidth),
  ).resolves.toBe(true);
  await click("Return to entrance");
  await expect(page.locator(".warTime")).toContainText("Day 1");
});

for (const [chapter, house, name, flat] of [
  [2, "human", "frosthaven", false],
  [3, "elf", "starfall", true],
  [4, "goblin", "emberfen", true],
  [5, "undead", "nightfall", false],
] as const)
  test(
    "Regional capital keeps construction aligned in " + name,
    async ({ page }, info) => {
      const book = emptyBook(),
        w = startWorld(chapter, false, false, house, "Darkwater", 2, true);
      book.last = chapter;
      book.games[chapter] = w;
      w.day = 8;
      w.seenScenes = [0, 1, 2];
      const p = w.sides[0];
      p.castleTier = 2;
      p.built = [0, 1, 3];
      p.upgrades = { 0: 2, 1: 1, 3: 1 };
      p.work = { id: 4, ready: 10 };
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      if (flat) {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.addInitScript(() => {
          const get = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (type, ...args) {
            return type.startsWith("webgl")
              ? null
              : get.call(this, type, ...args);
          };
        });
      }
      await seedWorld(page, book);
      const click = (label: string) => button(page, label).click();
      const resume = async () => {
        await click("Kingdoms");
        await click("Resume · Day 8");
      };
      await resume();
      const ward = page.locator(".mapWard");
      await expect(ward).toHaveAttribute("data-kit", name);
      await expect(ward).toHaveAttribute("data-project", "4");
      await expect(ward).toHaveAttribute("data-plots", "0,1,3");
      await click("Castle");
      const town = page.locator(".capitalView");
      await expect(town.locator("canvas[data-terrain=ready]")).toHaveAttribute(
        "data-kit",
        name,
      );
      await expect(town.locator(".capitalPainting")).toHaveCount(flat ? 1 : 0);
      await expect(town.locator("[data-plot='4']")).toHaveAttribute(
        "data-state",
        "building",
      );
      await town.screenshot({ path: info.outputPath(name + ".jpg") });
      await town.locator("[data-plot='4']").click();
      await expect(town.locator(".plotInfo")).toContainText("2 days left");
      await click("Inspect Academy");
      await expect(page.locator(".workshopBook")).toContainText("Ready day 10");
      await click("Close workshops");
      await page.reload();
      await resume();
      await expect(ward).toHaveAttribute("data-project", "4");
      expect(errors).toEqual([]);
    },
  );
test("A missing regional sheet keeps the original castle and building list usable", async ({
  page,
}) => {
  const book = emptyBook(),
    w = startWorld(1, false, false, undefined, "Rain", 2, true);
  book.last = 1;
  book.games[1] = w;
  w.day = 8;
  w.seenScenes = [0, 1, 2];
  await page.route("**/briarwatch-buildings.webp", (route) => route.abort());
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 8").click();
  await expect(page.locator(".country[data-terrain=ready]")).toBeVisible();
  await expect(page.locator(".mapWard")).toHaveCount(0);
  await button(page, "Castle").click();
  await expect(
    page.locator(".capitalView canvas[data-kit=briarwatch]"),
  ).toBeVisible();
});

async function checkDynastyArt(page: Page) {
  const leaf = page.locator(".dynastyLeaf");
  await leaf.evaluate(async (el) => {
    await document.fonts.ready;
    await Promise.all(
      [...el.querySelectorAll(".dynastyPainting,.dynastyHero")].map(
        async (layer) => {
          const img = new Image();
          img.src = getComputedStyle(layer).backgroundImage.split('"')[1];
          await img.decode();
        },
      ),
    );
    await Promise.all(el.getAnimations().map((anim) => anim.finished));
  });
  expect(
    await leaf.evaluate((el) => [
      el.scrollTop,
      el.scrollWidth - el.clientWidth,
    ]),
  ).toEqual([0, 0]);
  await expect(page.locator(".dynastyBook>nav button").last()).toBeInViewport({
    ratio: 0.98,
  });
}
function dynastyFixture() {
  const book = emptyBook();
  for (let i = 0; i < 6; i++) {
    const w = startWorld(i, false, false, undefined, "River", 2, true);
    w.winner = 0;
    w.day = 44 + i;
    if (w.road) w.road.ending = "Coronation";
    if (w.bells) w.bells.ending = "Silence";
    if (w.winter) w.winter.ending = "Exodus";
    if (w.emerald) w.emerald.ending = "Concord";
    if (w.karth) w.karth.ending = "Strike";
    if (w.cinder) w.cinder.ending = "Chorus";
    book.games[i] = w;
  }
  const treaty = structuredClone(book.games[0]);
  treaty.road!.ending = "Surrender";
  treaty.road!.terms = "freeTowns";
  book.archives = [{ name: "Charter", world: treaty, time: 1 }];
  book.treaty = "freeTowns";
  return book;
}
test("Dynasty opens an archived letter with a new captain and keeps it through reload", async ({
  page,
}) => {
  const book = dynastyFixture();
  book.games[1] = startWorld(1);
  book.games[1].day = 6;
  await page.setViewportSize({ width: 1366, height: 768 });
  await seedWorld(page, book);
  const click = (s: string) => button(page, s).click();
  await click("Kingdoms");
  await click("Dynasty");
  const ledger = page.getByRole("dialog", { name: "Dynasty chronicle" });
  await expect(ledger).toContainText("Five stools and a crown");
  await ledger.getByLabel("Recorded ending").selectOption("ferrymen");
  await expect(ledger).toContainText("The ferryman’s law");
  await checkDynastyArt(page);
  await page.screenshot({ path: ".cache/dynasty.jpg", animations: "disabled" });
  await click("Replay epilogue");
  await expect(
    page.getByRole("dialog", { name: "Campaign story" }),
  ).toContainText("The guilds cut");
  await click("Skip story");
  await click("Carry to Briarwatch");
  const settings = page.getByRole("dialog", { name: "Customize campaign" });
  await expect(settings.getByLabel("Dynasty letter")).toHaveValue("ferrymen");
  await click("Lead with Isolde");
  await expect(button(page, "Lead with Isolde")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.screenshot({
    path: ".cache/dynasty-start.jpg",
    animations: "disabled",
  });
  await click("Raise the banner");
  await expect(page.getByRole("alertdialog")).toContainText("Save day 6");
  await click("Archive and continue");
  const story = page.getByRole("dialog", { name: "Campaign story" });
  await expect(story).toContainText("Aldric to Isolde");
  await expect(story).toContainText("A charcoal map");
  await page.screenshot({
    path: ".cache/dynasty-letter.jpg",
    animations: "disabled",
  });
  await page.reload();
  await click("Kingdoms");
  await click("Resume · Day 1");
  await expect(story).toContainText("Aldric to Isolde");
  await click("Read prologue");
  await expect(story).toContainText("A bell beneath the roots");
  await click("Continue");
  await click("Take command");
  await expect(page.locator(".country[data-terrain=ready]")).toBeVisible({
    timeout: 15000,
  });
  await click("Campaigns");
  await click("Archives");
  await expect(page.locator(".archivedTurn").first()).toContainText(
    "Blackwood · Day 6",
  );
});
test("Dynasty shows all six realms on a phone and replays the reply after a victory", async ({
  page,
}) => {
  const book = dynastyFixture();
  book.games[3].dynasty = { gift: "lantern", sender: 0, captain: 20 };
  await page.setViewportSize({ width: 390, height: 844 });
  await seedWorld(page, book);
  const click = (s: string) => button(page, s).click();
  await click("Kingdoms");
  await click("Dynasty");
  const ledger = page.getByRole("dialog", { name: "Dynasty chronicle" });
  await expect(ledger).toContainText("6 of 6 realms");
  for (const id of [0, 1, 2, 4, 5, 3]) {
    await ledger
      .getByRole("button", { name: new RegExp(campaign[id].homeland) })
      .filter({ hasText: campaign[id].homeland })
      .last()
      .click();
    await expect(ledger.locator(".dynastyText>small")).toContainText(
      campaign[id].homeland,
    );
    expect(
      await ledger.evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(1);
    await checkDynastyArt(page);
    await page.screenshot({
      path: ".cache/dynasty-" + id + ".jpg",
      animations: "disabled",
    });
  }
  await click("Replay epilogue");
  await click("Continue");
  await click("Read the reply");
  const story = page.getByRole("dialog", { name: "Campaign story" });
  await expect(story).toContainText("The first shadow beneath the oak");
  await story.locator(".storyVista image").evaluate(async (el) => {
    const img = new Image();
    img.src = el.getAttribute("href")!;
    await img.decode();
  });
  await page.screenshot({
    path: ".cache/dynasty-answer.jpg",
    animations: "disabled",
  });
  await click("Close scene");
  await expect(ledger).toBeVisible();
  await click("Close dynasty");
  await expect(ledger).toHaveCount(0);
});
test("Dynasty leaves an independent start unchanged before the first victory", async ({
  page,
}) => {
  await page.goto("/");
  const click = (s: string) => button(page, s).click();
  await click("Kingdoms");
  await click("Dynasty");
  await expect(page.getByRole("dialog")).toContainText("An unwritten page");
  await checkDynastyArt(page);
  await page.screenshot({
    path: ".cache/dynasty-empty.jpg",
    animations: "disabled",
  });
  await click("View Ironhold");
  await click("Customize");
  await expect(page.getByLabel("Dynasty letter")).toHaveCount(0);
  await click("Raise the banner");
  await expect(button(page, "Continue")).toBeVisible();
  await expect(button(page, "Read prologue")).toHaveCount(0);
});

test("Epic offers a frontier contest, maps all 14 districts and resumes on mobile", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string | RegExp) => button(page, name).click();
  await page.goto("/");
  await click("Kingdoms");
  await button(page, "Customize").first().click();
  await page.getByLabel("Map size").selectOption("epic");
  await page.getByLabel("Geography").selectOption("wilds");
  await page.getByLabel("Victory").selectOption("story");
  await page.getByLabel("Map seed").evaluate((input) => {
    const data = new DataTransfer();
    data.setData("text/plain", "OB1/1/crags/4/keeps/Blue Valley");
    input.dispatchEvent(
      new ClipboardEvent("paste", {
        bubbles: true,
        cancelable: true,
        clipboardData: data,
      }),
    );
  });
  await expect(page.getByLabel("Geography")).toHaveValue("crags");
  await expect(page.getByLabel("Kingdoms on the map")).toHaveValue("4");
  await expect(page.getByLabel("Map seed")).toHaveValue("Blue Valley");
  await page.screenshot({ path: ".cache/epic-setup.jpg" });
  await click("Raise the banner");
  await click("Skip story");
  const terrain = page.locator(".country[data-terrain=ready]");
  await expect(terrain).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".overland")).toHaveCSS("width", "11970px");
  await expect(page.locator(".districtTitle")).toHaveText("Ironhold Vale");
  await page.locator(".marchPanel summary").click();
  await expect(page.locator(".marchPanel button")).toHaveCount(6);
  await page.locator(".marchPanel button").first().click();
  await expect(page.locator(".districtTitle")).toHaveText("Westreach");
  await page.screenshot({ path: ".cache/epic-site.jpg" });
  await click("War table");
  await expect(page.locator(".chartRegion")).toHaveCount(14);
  await page.screenshot({ path: ".cache/epic-chart.jpg" });
  await click("Close war table");
  await click("End turn");
  await expect(page.locator(".warTime")).toContainText("Day 2", {
    timeout: 12000,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await click("Kingdoms");
  await click("Resume · Day 2");
  await expect(terrain).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".overland")).toHaveCSS("height", "5655px");
  await expect(page.locator(".districtTitle")).toBeInViewport();
  expect(
    await terrain.evaluate((c) => (c as HTMLCanvasElement).width),
  ).toBeLessThan(3100);
  await page.screenshot({ path: ".cache/epic-phone.jpg" });
  expect(errors).toEqual([]);
});

test("Epic settles the fourth keep on the third dawn and records the frontier honour", async ({
  page,
}) => {
  const book = emptyBook(),
    w = startWorld(0, false, false, undefined, "Ash", 2, true, "downs", true);
  w.day = 4;
  w.seenScenes = [0];
  const claim = w.marches!;
  for (const id of claim.sites.slice(0, 4)) w.map[id].owner = 0;
  claim.leader = 0;
  claim.dawns = 2;
  book.games[0] = w;
  await seedWorld(page, book);
  const click = (s: string) => button(page, s).click();
  await click("Kingdoms");
  await click("Resume · Day 4");
  await expect(page.locator(".marchPanel summary")).toContainText("2/3 dawns");
  await click("End turn");
  await expect(page.locator(".warEnd")).toContainText("Warden of the marches", {
    timeout: 12000,
  });
  await expect(page.locator(".warEnd")).toContainText("The third dawn");
  await click("Skip story");
  await expect(page.locator(".warEnd h1")).toHaveText("Kingdom won");
});

test("Epic warns before the rival's third dawn and explains the loss", async ({
  page,
}) => {
  const book = emptyBook(),
    w = startWorld(0, false, false, undefined, "Ash", 2, true, "wilds", true);
  w.day = 4;
  w.seenScenes = [0];
  const claim = w.marches!;
  for (const id of claim.sites.slice(0, 4)) w.map[id].owner = 1;
  claim.leader = 1;
  claim.dawns = 2;
  book.games[0] = w;
  await seedWorld(page, book);
  const click = (s: string) => button(page, s).click();
  await click("Kingdoms");
  await click("Resume · Day 4");
  await expect(page.locator(".marchPanel[data-alert] summary")).toContainText(
    "Stop rival by dawn",
  );
  await click("End turn");
  await expect(page.locator(".warEnd")).toContainText(
    "Your rival held four frontier keeps",
    { timeout: 12000 },
  );
  await expect(
    page.getByRole("heading", { name: "The last watch" }),
  ).toBeVisible();
  await click("Skip story");
  await expect(page.locator(".warEnd h1")).toHaveText("Kingdom lost");
});

function secondReignFixture() {
  const book = emptyBook();
  const w = startWorld(0, false, false, undefined, "River", 2, true);
  w.winner = 0;
  w.day = 44;
  w.road!.ending = "Coronation";
  book.games[0] = w;
  book.records[0] = { wins: 1, best: 44 };
  return book;
}
test("Second Reign crowns Thorek, binds two courts and retains an issued decree through reload", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(7500);
  await seedWorld(page, secondReignFixture());
  const click = (s: string) => button(page, s).click();
  await click("Kingdoms");
  await click("New run");
  await click("Second Reign");
  const modal = page.getByRole("dialog", { name: "Second Reign" });
  await click("Crown Thorek");
  await page.getByLabel("Starting ally").selectOption("1");
  await modal.getByText("No recall", { exact: true }).click();
  await modal.getByText("One banner", { exact: true }).click();
  await expect(modal).toContainText("The Golden Hart");
  await expect(modal.locator(".reignPortrait")).toHaveCount(4);
  await modal.locator(".reignPortrait").evaluateAll(async (els) => {
    await document.fonts.ready;
    await Promise.all(
      els.map(async (el) => {
        const img = new Image();
        img.src = getComputedStyle(el).backgroundImage.split('"')[1];
        await img.decode();
      }),
    );
  });
  await modal.locator(".reignScroll").evaluate((el) => (el.scrollTop = 0));
  await page.screenshot({ path: ".cache/reign-court.jpg" });
  await click("Confirm choices");
  await expect(page.getByLabel("Kingdoms on the map")).toHaveValue("4");
  await click("Raise the banner");
  await click("Continue");
  await expect(page.locator(".storyQuote")).toContainText("Darius");
  await click("Take the crown");
  await expect(page.locator(".coronationText")).toContainText(
    "Thorek takes the crown",
  );
  await page.locator(".coronationArt").evaluate(async (el) => {
    const img = new Image();
    img.src = getComputedStyle(el).backgroundImage.split('"')[1];
    await img.decode();
    await Promise.all(
      el
        .parentElement!.querySelector(".storyWords")!
        .getAnimations()
        .map((anim) => anim.finished),
    );
  });
  await page.screenshot({ path: ".cache/reign-prologue.jpg" });
  await click("Take command");
  await expect(page.locator(".country[data-terrain=ready]")).toBeVisible({
    timeout: 15000,
  });
  await expect(page.locator(".castleRecall")).toBeDisabled();
  await expect(page.locator(".castleRecall")).toContainText("Oath sworn");
  await click("Diplomacy · 4 kingdoms");
  await expect(
    page
      .getByRole("article", { name: "The Ashen Bell" })
      .locator("strong[data-relation]"),
  ).toHaveText("Alliance");
  await expect(
    page
      .getByRole("article", { name: "The Golden Hart" })
      .locator("strong[data-relation]"),
  ).toHaveText("War");
  await click("Back to map");
  await click("Castle");
  await page
    .locator(".construction button")
    .filter({ hasText: "Hall of Vows" })
    .first()
    .click();
  await click("Map");
  await expect(page.locator(".siteWork")).toHaveText("3d left");
  await page.locator(".reignOrders summary").click();
  await click("Issue decree · 4 ore");
  await expect(page.locator(".siteWork")).toHaveText("2d left");
  await expect(button(page, "Ready day 8").first()).toBeDisabled();
  await page.screenshot({ path: ".cache/reign-map.jpg" });
  await page.reload();
  await click("Kingdoms");
  await click("Resume · Day 1");
  await page.locator(".reignOrders summary").click();
  await expect(page.locator(".reignOrders button")).toHaveText("Ready day 8");
  await expect(page.locator(".siteWork")).toHaveText("2d left");
  await click("Manage armies");
  await expect(page.getByText(/One banner · Your oath/)).toBeVisible();
  expect(errors).toEqual([]);
});
test("Second Reign adapts to a phone, cancels and resets before a new campaign", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedWorld(page, secondReignFixture());
  const click = (s: string) => button(page, s).click();
  await click("Kingdoms");
  await click("New run");
  await click("Second Reign");
  await click("Crown Veska");
  await expect(button(page, "Confirm choices")).toBeInViewport();
  expect(
    await page
      .locator(".reignScroll")
      .evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBe(0);
  await page.screenshot({ path: ".cache/reign-phone.jpg" });
  await click("Cancel Second Reign");
  await click("Second Reign");
  await expect(button(page, "Crown Veska")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await click("Crown Seraph");
  await page.getByLabel("Starting ally").selectOption("5");
  await page.getByText("War levy", { exact: true }).click();
  await page.screenshot({ path: ".cache/reign-phone2.jpg" });
  await click("Reset choices");
  await click("Confirm choices");
  await expect(page.getByLabel("Kingdoms on the map")).toHaveValue("2");
  await click("Raise the banner");
  await click("Skip story");
  await expect(page.locator(".warTime")).toBeVisible();
  await expect(page.locator(".reignOrders")).toHaveCount(0);
});
test("Second Reign does not complicate first-time campaign setup", async ({
  page,
}) => {
  await page.goto("/");
  await button(page, "Kingdoms").click();
  await button(page, "Customize").first().click();
  await expect(page.getByLabel("Map size")).toBeVisible();
  await expect(button(page, "Second Reign")).toHaveCount(0);
});

test("Second Reign keeps Dynasty letters and captains through every coronation on a phone", async ({
  page,
}) => {
  test.setTimeout(80000);
  await page.setViewportSize({ width: 390, height: 844 });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (s: string) => button(page, s).click();
  for (const name of ["Seraph", "Caladren", "Veska", "Thorek"]) {
    const book = secondReignFixture();
    book.games[5] = dynastyFixture().games[5];
    await seedWorld(page, book);
    await click("Kingdoms");
    await click("New run");
    await click("Second Reign");
    await click("Crown " + name);
    await page.getByLabel("Starting ally").selectOption("4");
    await click("Confirm choices");
    await page.getByLabel("Dynasty letter").selectOption("chorus");
    await click("Lead with Rowan");
    await click("Raise the banner");
    await expect(page.locator(".storyQuote")).toContainText("to Rowan");
    await click("Read prologue");
    await click("Continue");
    await click("Take the crown");
    await expect(page.locator(".coronationText")).toContainText(
      name + " takes the crown",
    );
    await expect(button(page, "Take command")).toBeInViewport();
    await page.locator(".coronationArt").evaluate(async (el) => {
      const img = new Image();
      img.src = getComputedStyle(el).backgroundImage.split('"')[1];
      await img.decode();
      await Promise.all(
        el
          .parentElement!.querySelector(".storyWords")!
          .getAnimations()
          .map((anim) => anim.finished),
      );
    });
    await page.screenshot({ path: ".cache/reign-" + name + ".jpg" });
    await click("Take command");
    await expect(button(page, "Lead army 1 · Rowan")).toBeVisible();
    await expect(page.locator(".reignOrders summary")).toContainText(name);
  }
  expect(errors).toEqual([]);
});

test("Rival crown starts in Highcastle and survives a reload", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(9000);
  await seedWorld(page, secondReignFixture());
  const click = (s: string) => button(page, s).click();
  await click("Kingdoms");
  await click("New run");
  await click("Second Reign");
  await click("Play as Darius");
  await expect(button(page, "Play as Darius")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.screenshot({ path: ".cache/rival-court.jpg" });
  await page.setViewportSize({ width: 390, height: 844 });
  const modal = page.locator(".reignScroll");
  expect(
    await modal.evaluate((e) => e.scrollWidth - e.clientWidth),
  ).toBeLessThan(2);
  await page.screenshot({ path: ".cache/rival-phone.jpg" });
  await page.setViewportSize({ width: 1440, height: 910 });
  await click("Confirm choices");
  await click("Raise the banner");
  await expect(page.locator(".storyWords")).toContainText("the mint");
  await click("Continue");
  await expect(page.locator(".storyQuote")).toContainText("Darius");
  await page.locator(".coronationArt").evaluate(async (e) => {
    const img = new Image();
    img.src = getComputedStyle(e).backgroundImage.split('"')[1];
    await img.decode();
    await Promise.all(
      e
        .parentElement!.querySelector(".storyWords")!
        .getAnimations()
        .map((anim) => anim.finished),
    );
  });
  await page.screenshot({ path: ".cache/rival-story.jpg" });
  await click("Take command");
  await expect(page.locator(".country[data-terrain=ready]")).toBeVisible({
    timeout: 18000,
  });
  await page.locator(".rivalOrders summary").click();
  await expect(page.locator(".claimSeats button")).toHaveCount(3);
  await expect(page.locator(".claimPath").first()).toBeDisabled();
  await page.screenshot({ path: ".cache/rival-map.jpg" });
  await page.reload();
  await click("Kingdoms");
  await click("Resume · Day 1");
  await expect(page.locator(".rivalOrders")).toContainText("Darius");
  expect(errors).toEqual([]);
});
test("Rival crown decision points to a western seat and locks in across saves", async ({
  page,
}) => {
  const book = secondReignFixture();
  const w = startWorld(
    0,
    false,
    true,
    undefined,
    "River",
    2,
    true,
    undefined,
    false,
    { rival: true, ally: 0, trials: [] },
  );
  w.map[w.mandate!.sites[1]].owner = 2;
  w.map[w.mandate!.sites[2]].owner = 3;
  w.day = 8;
  w.sides[0].seals = [w.map.findIndex((v) => v.kind === "V")];
  w.seenScenes = [0, 1];
  book.games[0] = w;
  await seedWorld(page, book);
  const resume = async () => {
    await button(page, "Kingdoms").click();
    await button(page, "Resume · Day 8").click();
  };
  await resume();
  const order = page.locator(".rivalOrders");
  await expect(order.locator(".claimPath")).toHaveCount(2);
  await order.getByText("Publish the ledgers").click();
  await order.locator("summary").click();
  await expect(order.locator(".claimPath")).toHaveCount(1);
  await expect(order.locator(".claimSeats")).toContainText(
    "Ally · The Golden Hart",
  );
  await expect(order.locator(".claimSeats")).toContainText("The Ashen Bell");
  await expect(order).toContainText("1/2 seats");
  await order.locator(".claimSeats button").first().click();
  await expect(
    page.getByRole("button", {
      name: "Western seat · " + w.map[w.mandate!.sites[0]].name,
      exact: true,
    }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".country[data-terrain=ready]")).toBeVisible({
    timeout: 18000,
  });
  await page.screenshot({ path: ".cache/rival-seat.jpg" });
  await page.reload();
  await resume();
  await expect(order.locator("summary")).toContainText("0/3 dawns");
});

test("Rival crown previews an uncharted approach and opens the right treaty on mobile", async ({
  page,
}) => {
  test.setTimeout(50000);
  const book = secondReignFixture();
  const w = startWorld(
    0,
    false,
    true,
    undefined,
    "River",
    6,
    true,
    "downs",
    true,
    { rival: true, ally: 0, trials: [] },
  );
  w.day = 8;
  w.seenScenes = [0, 1];
  w.sides[0].seals = [w.map.findIndex((v) => v.kind === "V")];
  w.sides[0].save.gold = 800;
  w.map[w.mandate!.sites[2]].owner = 4;
  book.games[0] = w;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 8").click();
  const order = page.locator(".rivalOrders");
  await order.getByText("Publish the ledgers").click();
  await order.locator("summary").click();
  const seats = order.locator(".claimSeats button");
  await seats.first().click();
  const prompt = page.locator(".destination .routeLead");
  await expect(prompt).toContainText("MP · Today");
  await expect(page.locator(".country[data-terrain=ready]")).toBeVisible({
    timeout: 18000,
  });
  await prompt.scrollIntoViewIfNeeded();
  await page.screenshot({ path: ".cache/waypoint.jpg" });
  await button(page, "Preview route").click();
  await expect(page.locator(".destination")).toContainText("Wilderness");
  await expect(button(page, "Ride here")).toBeEnabled();
  await button(page, "Back to " + w.map[w.mandate!.sites[0]].name).click();
  await expect(prompt).toContainText("MP · Today");
  await page.setViewportSize({ width: 390, height: 844 });
  if (!(await seats.last().isVisible())) await order.locator("summary").click();
  await seats.last().click();
  await expect(prompt).toContainText("count this seat");
  await prompt.scrollIntoViewIfNeeded();
  await page.screenshot({ path: ".cache/waypoint-phone.jpg" });
  await button(page, "Review treaties").click();
  const court = page.locator(".embassies article").first();
  await expect(court).toHaveAttribute("aria-label", w.sides[4].court!.name);
  await expect(court.locator("strong")).toHaveText("Neutral");
  await court.getByRole("button", { name: /Ally/ }).click();
  await expect(court.locator("strong")).toHaveText("Alliance");
  await page.reload();
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 8").click();
  await order.locator("summary").click();
  await expect(seats.last()).toContainText("Ally · " + w.sides[4].court!.name);
});

test("Rival crown warns of a siege and links directly to the gate watch on mobile", async ({
  page,
}) => {
  test.setTimeout(50000);
  const book = secondReignFixture();
  const w = startWorld(
    0,
    false,
    true,
    undefined,
    "River",
    2,
    true,
    undefined,
    false,
    { rival: true, trials: [] },
  );
  w.day = 22;
  w.seenScenes = [0, 1];
  const [ours, enemy] = w.sides;
  enemy.wins = 20;
  enemy.seals = [10, 15];
  for (const id of [1, 2, 3, 4, 92]) w.map[id].owner = 1;
  ours.save.roster.push(0, 1, 2, 3);
  book.games[0] = w;
  await seedWorld(page, book);
  const resume = async () => {
    await button(page, "Kingdoms").click();
    await button(page, "Resume · Day 22").click();
  };
  await resume();
  const alert = page.locator(".westernThreat");
  await expect(alert).toContainText("Ironhold can besiege you");
  await expect(alert).toContainText("Review gate · Militia");
  await expect(alert).toContainText("Seize 1 rival estate");
  await expect(page.locator(".country[data-terrain=ready]")).toBeVisible({
    timeout: 18000,
  });
  await page.screenshot({ path: ".cache/western-threat.jpg" });
  await page.setViewportSize({ width: 390, height: 844 });
  await alert.click();
  const panel = page.getByRole("region", { name: "Castle garrison" });
  await expect(panel).toBeInViewport();
  await expect(panel).toBeFocused();
  await expect(panel).toContainText("Militia · Level 9");
  await expect(panel.locator(".gateRow .face")).toHaveCount(4);
  await button(page, "Post guards").click();
  const choices = panel.locator(".guardPicker button");
  await expect(choices.first()).toContainText("Lv 1");
  for (let i = 0; i < 4; i++) await choices.nth(i).click();
  await expect(panel).toContainText("below the militia");
  await panel.scrollIntoViewIfNeeded();
  await page.screenshot({ path: ".cache/western-guards.jpg" });
  await page.reload();
  await resume();
  await expect(alert).toContainText("Review gate · 4/4 guards");
  await alert.click();
  await expect(panel).toBeInViewport();
  await button(page, "Recall all").click();
  await expect(panel).toContainText("Militia · Level 9");
  await button(page, "Map").click();
  await button(page, /Locate Stagbridge/).click();
  await expect(page.locator(".destination h2")).toHaveText("Stagbridge");
  await expect(alert).toHaveAttribute("data-ready", "true");
  await page.locator(".destination .royalAction").click();
  await expect(alert).toHaveAttribute("data-ready", "false", {
    timeout: 12000,
  });
  await expect(alert).toContainText("4/5 estates");
  await expect(page.locator(".counterEstate")).toHaveCount(0);
});

test("Rival crown rehearsal lets the player break a siege or stand at the gate without overwriting a campaign", async ({
  page,
}) => {
  test.setTimeout(80000);
  const book = emptyBook();
  book.games[0] = startWorld(0);
  await seedWorld(page, book);
  await page.goto("/scripts/siege-review.html");
  await expect(page.locator(".westernThreat")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await button(page, /Locate Stagbridge/).click();
  await page.locator(".destination .royalAction").click();
  await expect(page.locator(".westernThreat")).toContainText("4/5 estates", {
    timeout: 12000,
  });
  await page.reload();
  await expect(page.locator(".westernThreat")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await button(page, "End turn").click();
  await expect(page.locator(".arena")).toBeVisible({ timeout: 18000 });
  await page.goto("/");
  await button(page, "Kingdoms").click();
  await expect(button(page, "Resume · Day 1")).toBeVisible();
});

test("Rival crown wins by accord and sends Darius’s penny to Blackwood", async ({
  page,
}) => {
  const book = secondReignFixture(),
    w = startWorld(
      0,
      false,
      true,
      undefined,
      "River",
      2,
      true,
      undefined,
      false,
      { rival: true, trials: [] },
    );
  w.day = 4;
  w.seenScenes = [0, 1, 2];
  w.sides[0].seals = [10, 15];
  w.sides[0].wins = 12;
  for (const id of w.mandate!.sites) w.map[id].owner = 0;
  Object.assign(w.mandate!, { path: "accord", dawns: 2 });
  book.games[0] = w;
  await seedWorld(page, book);
  const click = (s: string) => button(page, s).click();
  await click("Kingdoms");
  await click("Resume · Day 4");
  await expect(page.locator(".rivalOrders summary")).toContainText("2/3 dawns");
  await click("End turn");
  await expect(page.locator(".warEnd")).toContainText("Keeper of the accord", {
    timeout: 12000,
  });
  await expect(page.locator(".warEnd")).not.toContainText(
    "Ironhold has fallen",
  );
  await click("Skip story");
  await click("Open dynasty chronicle");
  await expect(page.locator(".dynastyLetter")).toContainText(
    "The king’s penny",
  );
  await click("Carry to Briarwatch");
  await click("Raise the banner");
  await expect(page.locator(".storyQuote")).toContainText("Darius to Osric");
  await expect(page.locator(".storyWords")).toContainText("Highcastle");
});

test("Castle workshops inspect all rooms and tiers, preview a smithy and start an upgrade", async ({
  page,
}) => {
  test.setTimeout(80000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const book = emptyBook(),
    w = startWorld(0),
    p = w.sides[0];
  w.day = 5;
  p.castleTier = 2;
  p.built = [0, 3, 7];
  p.save.gold = 900;
  p.wood = 12;
  p.stone = 11;
  book.games[0] = w;
  await page.setViewportSize({ width: 1440, height: 940 });
  await seedWorld(page, book);
  const click = (s: string) => button(page, s).click();
  await click("Kingdoms");
  await click("Resume · Day 5");
  await click("Castle");
  const town = page.locator(".keepVista"),
    info = town.locator(".plotInfo");
  await expect(town.locator("canvas[data-terrain=ready]")).toBeVisible({
    timeout: 15000,
  });
  await click("Plots");
  await town.locator("[data-plot='3']").click();
  await expect(info.locator(".workshopRoom")).toHaveAttribute("data-tier", "1");
  await click("Preview");
  await expect(info.locator(".workshopRoom")).toHaveAttribute("data-tier", "2");
  await click("Inspect Blacksmith");
  const bookUI = page.getByRole("dialog", { name: "Castle workshops" });
  await expect(bookUI).toBeVisible();
  const art = bookUI.locator(".workshopRoom");
  const tabs = bookUI
    .getByRole("group", { name: "Construction tiers" })
    .locator("button");
  const decoded = async () =>
    art.evaluate(async (el) => {
      const image = el.querySelector("img")!;
      await image.decode();
      return image.naturalWidth;
    });
  await expect(tabs.nth(1)).toHaveAttribute("aria-pressed", "true");
  await expect(bookUI).toContainText("405 gold · 6 wood · 9 stone");
  await expect(bookUI).toContainText("Ready day 7");
  expect(await decoded()).toBeGreaterThan(1550);
  await page.screenshot({ path: ".cache/forge-interior.jpg" });
  await tabs.nth(2).click();
  await expect(bookUI).toContainText("Requires Stone citadel");
  await expect(bookUI.locator(".primary")).toHaveCount(0);
  await page.keyboard.press("ArrowRight");
  await expect(bookUI.locator("h2")).toHaveText("Academy");
  await page.keyboard.press("ArrowLeft");
  const rooms = new Set<string>();
  for (let tier = 1; tier <= 3; tier++) {
    await tabs.nth(tier - 1).click();
    expect(await decoded()).toBeGreaterThan(1550);
    for (let turn = 0; turn < 9; turn++) {
      const id = (turn + 3) % 9;
      await expect(art).toHaveAttribute("data-room", String(id));
      await expect(art).toHaveAttribute("data-tier", String(tier));
      rooms.add(
        await art
          .locator("img")
          .evaluate(
            (e) => e.currentSrc + " " + e.style.left + " " + e.style.transform,
          ),
      );
      await click("Next workshop");
    }
  }
  expect(rooms.size).toBe(27);
  for (const [width, height] of [
    [390, 844],
    [320, 600],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(art).toBeInViewport();
    expect(
      await bookUI.evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThan(2);
    await page.screenshot({ path: ".cache/forge-" + width + ".jpg" });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.keyboard.press("Escape");
  await expect(bookUI).toHaveCount(0);
  await expect(button(page, "Inspect Blacksmith")).toBeFocused();
  await expect(info).toBeVisible();
  await click("Inspect Blacksmith");
  await click("Upgrade Blacksmith · 2d");
  await expect(info).toContainText("Upgrading · 2 days left");
  await expect(info.locator(".workshopRoom")).toHaveAttribute("data-tier", "2");
  await click("Inspect Blacksmith");
  await expect(bookUI).toContainText("Ready day 7");
  await expect(bookUI.locator(".primary")).toHaveCount(0);
  await click("Close workshops");
  await click("Close plot");
  await click("Workshops");
  await expect(bookUI.locator("h2")).toHaveText("Town hall");
  await tabs.nth(1).click();
  await expect(bookUI).toContainText("Builders busy until day 7");
  await click("Close workshops");
  expect(errors).toEqual([]);
});
test("Castle workshops handle missing materials and a locked future tier without WebGL", async ({
  page,
}) => {
  const book = emptyBook(),
    w = startWorld(0);
  book.games[0] = w;
  w.sides[0].stone = 1;
  await page.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith("webgl") ? null : orig.call(this, type, ...args);
    };
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await seedWorld(page, book);
  const click = (s: string) => button(page, s).click();
  await click("Kingdoms");
  await click("Resume · Day 1");
  await click("Castle");
  await expect(
    page.locator(".capitalPainting[data-terrain=ready]"),
  ).toBeVisible();
  await page.locator("[data-plot='3']").click();
  await click("Inspect Blacksmith");
  const bookUI = page.locator(".workshopBook");
  await expect(bookUI).toContainText("Need 5 stone");
  await expect(bookUI.locator(".primary")).toHaveCount(0);
  await bookUI.getByRole("button", { name: /Reinforced/ }).click();
  await expect(bookUI).toContainText("Requires Reinforced keep");
  await click("Close workshops");
  await expect(page.locator(".plotInfo")).toContainText("Vacant plot");
});

test("Castle workshops review uses a disposable keep and preserves construction when a sheet fails", async ({
  page,
}) => {
  await page.route("**/atlas/workshops-2.webp", (r) => r.abort());
  await page.goto("/scripts/capital-review.html?workshops");
  const dialog = page.locator(".workshopBook");
  await expect(
    dialog.getByRole("img", { name: "Blacksmith exterior" }),
  ).toBeVisible();
  await button(page, "Upgrade Blacksmith · 2d").click();
  await expect(page.locator(".plotInfo")).toContainText("2 days left");
  await page.reload();
  await expect(dialog.locator("footer")).toContainText("Ready day 3");
  await button(page, "Close workshops").click();
  await expect(
    page.locator(".capitalView canvas[data-terrain=ready]"),
  ).toBeVisible();
  if (await button(page, "Full screen castle").count()) {
    await button(page, "Full screen castle").click();
    await button(page, "Plots").click();
    await page.locator("[data-plot='3']").click();
    await button(page, "Inspect Blacksmith").click();
    await expect(dialog).toBeInViewport();
    await button(page, "Close workshops").click();
    await button(page, "Close plot").click();
    await button(page, "Exit full screen").click();
  }
});

for (const width of [390, 1366])
  test(
    "Epic previews a fourth keep rescue with Company II at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const book = emptyBook(),
        w = startWorld(
          0,
          false,
          false,
          undefined,
          "Ash",
          2,
          true,
          "downs",
          true,
        );
      w.day = 24;
      w.seenScenes = [0, 1];
      const c = w.marches!,
        [p, r] = w.sides,
        b = navigation(w, 0).board;
      const [at, , , , , defence] = c.sites;
      c.leader = 1;
      c.dawns = 2;
      for (const id of c.sites.slice(0, 5)) w.map[id].owner = 1;
      w.map[defence].owner = 0;
      r.position = b.ids[b.points[defence] - 1];
      p.save.roster.push(5, 6);
      p.companies = [
        { id: 1, position: b.ids[b.points[at] - 1], team: [5, 6], moves: 2 },
      ];
      book.games[0] = w;
      await seedWorld(page, book);
      await button(page, "Kingdoms").click();
      await button(page, "Resume · Day 24").click();
      const panel = page.locator(".marchPanel");
      await expect(panel).toContainText(
        "Take 2 rival keeps before dawn on day 25",
      );
      await expect(panel.locator(".keepRisk")).toContainText("in reach");
      await expect(page.locator(".marchMark[data-danger]")).toContainText(
        "Redoubt",
      );
      const preview = panel.locator(".keepRoute");
      await expect(preview).toContainText("Today · 10 MP");
      await expect(button(page, /Lead army 1/)).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(page.locator(".country[data-terrain=ready]")).toBeVisible({
        timeout: 15000,
      });
      if (width === 390) {
        await panel.locator("summary").click();
        await panel.locator("summary").click();
      }
      await expect(preview).toBeInViewport({ ratio: 1 });
      await preview.click({ trial: true });
      expect(
        await panel.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThan(2);
      await page.screenshot({ path: ".cache/keeps-" + width + ".jpg" });
      await preview.click();
      await expect(button(page, /Lead army 2/)).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(button(page, /Lead army 2/)).toContainText("250 MP");
      await expect(page.locator(".destination h2")).toContainText(
        "Kestrel Hall",
      );
      await expect(page.locator(".destination h2")).toBeInViewport();
      await expect(page.locator(".warTime")).toContainText("Day 24");
    },
  );

test("Epic defence rehearsal keeps the supply badge clear and offers a real defensive move", async ({
  page,
}) => {
  await page.goto("/scripts/siege-review.html?frontier=defend");
  await expect(page.locator(".country[data-terrain=ready]")).toBeVisible({
    timeout: 15000,
  });
  const keep = page.locator(".mapPlace:has(.marchMark[data-danger])");
  await expect(keep.locator(".marchMark")).toContainText("Kestrel Hall");
  await page.locator(".keepRoute").click();
  await expect(page.locator(".destination h2")).toContainText("Kestrel Hall");
  await expect
    .poll(() =>
      keep.evaluate(
        (el) =>
          el.querySelector(".roadBadge")!.getBoundingClientRect().top -
          el.querySelector(".marchMark")!.getBoundingClientRect().bottom,
      ),
    )
    .toBeGreaterThan(0);
  await page.locator(".destination .royalAction").click();
  await expect(button(page, /Lead army 2/)).toContainText("240 MP");
  await expect(page.locator(".marchPanel")).not.toContainText(
    "Preview defence",
  );
  await page.reload();
  await expect(page.locator(".keepRoute")).toContainText("Preview defence");
});

for (const width of [390, 1366])
  test(
    "Epic offers a counterattack or relief after two failed sieges at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/scripts/siege-review.html?frontier=shift");
      const panel = page.locator(".marchPanel");
      await expect(panel.locator("summary")).toContainText(
        "Frontier offensive",
      );
      await expect(panel.locator(".frontierOrders")).toContainText(
        "through day 37",
      );
      await expect(panel.locator(".keepRoute")).toHaveCount(2);
      await expect(page.locator(".country[data-terrain=ready]")).toBeVisible({
        timeout: 15000,
      });
      if (width === 390) {
        await panel.locator("summary").click();
        await panel.locator("summary").click();
      }
      await expect(
        panel.getByRole("button", { name: /Preview attack/ }),
      ).toBeInViewport();
      await page.screenshot({ path: ".cache/shift-" + width + ".jpg" });
      for (const [role, id, at] of [
        ["defence", 2, "Kestrel Hall"],
        ["attack", 1, "Redoubt"],
      ] as const) {
        await panel
          .getByRole("button", { name: new RegExp("Preview " + role) })
          .click();
        await expect(
          button(page, new RegExp("Lead army " + id)),
        ).toHaveAttribute("aria-pressed", "true");
        await expect(button(page, new RegExp("Lead army " + id))).toContainText(
          "250 MP",
        );
        await expect(page.locator(".destination h2")).toContainText(at);
      }
      await expect(page.locator(".warTime")).toContainText("Day 24");
    },
  );

test("Epic explains how allied keeps affect the count before changing a treaty", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const w = startWorld(
      0,
      false,
      false,
      undefined,
      "River",
      4,
      true,
      "downs",
      true,
    ),
    book = emptyBook();
  w.day = 17;
  w.seenScenes = [0, 1];
  w.sides[0].save.gold = 800;
  for (const id of w.marches!.sites.slice(0, 3)) w.map[id].owner = 2;
  book.games[0] = w;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await button(page, "Resume · Day 17").click();
  const panel = page.locator(".marchPanel");
  await panel.locator("summary").click();
  await expect(panel.locator(".keepBlocked")).toContainText("3 keeps");
  const select = () =>
    panel.getByRole("button", { name: /Kestrel Hall/ }).click();
  await select();
  const prompt = page.locator(".destination .routeLead");
  await expect(prompt).toContainText("must be at war");
  await button(page, "Review treaties").click();
  const terms = page.locator(".embassies article").first();
  await expect(terms).toHaveAttribute("aria-label", w.sides[2].court!.name);
  await expect(terms.locator(".keepTerms")).toContainText("Kestrel Hall");
  await expect(terms.locator(".keepTerms")).toContainText(
    "Only your own keeps count",
  );
  await terms.getByRole("button", { name: /Ally/ }).click();
  await button(page, "Back to map").click();
  await expect(panel.locator(".keepTreaty").first()).toContainText("Allied");
  await select();
  await expect(prompt).toContainText("Allied keeps do not count");
  await button(page, "Review treaties").click();
  await terms.getByRole("button", { name: /End alliance/ }).click();
  await expect(terms.locator(".keepTerms")).toContainText("day 24");
  await button(page, "Back to map").click();
  await expect(panel.locator(".keepTreaty").first()).toContainText(
    "Truce ends day 24",
  );
});

test("Ride to the bridge in 3D and recover on the painted map after graphics loss", async ({
  page,
}) => {
  test.setTimeout(60000);
  const w = startWorld(0),
    book = emptyBook(),
    errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const b = navigation(w, 0).board;
  const bridge = [...b.extras].find(([, v]) => v.kind === "P")![0];
  const p = w.sides[0];
  p.position = b.ids[b.at(bridge) - 3];
  for (const v of w.map) if (v.kind !== "C") v.next = 8;
  w.patrols = [];
  p.seen = w.map.map((_, i) => i);
  w.clearedSites = { [bridge]: 1 };
  book.games[0] = w;
  const nav = navigation(w, 0);
  expect(nav.plan(bridge)?.today.at(-1)).toBe(bridge);
  await page.setViewportSize({ width: 1366, height: 818 });
  await seedWorld(page, book);
  const click = (name: string) =>
    button(page, name).first().click({ timeout: 8000 });
  await click("Kingdoms");
  await click("Resume · Day 1");
  await click("Explore in 3D");
  const canvas = page.locator(".valleyWindow canvas");
  await expect(canvas).toHaveAttribute("data-valley", "ready", {
    timeout: 12500,
  });
  await click("Zoom in");
  await click("Zoom in");
  await page.waitForTimeout(900);
  await page
    .locator('[data-valley-pin="' + bridge + '"]')
    .click({ timeout: 6000 });
  await page.screenshot({ path: ".cache/valleyBridge.jpg", quality: 94 });
  await click("Confirm");
  await expect(page.locator(".valleyMap .rideMeter")).not.toContainText(
    "250 / 250",
  );
  await page.waitForTimeout(1050);
  await page.screenshot({ path: ".cache/valleyRiver.jpg", quality: 94 });
  const mp = await page.locator(".valleyMap .rideMeter").textContent();
  const bounds = (await canvas.boundingBox())!;
  await page.mouse.click(
    bounds.x + bounds.width * 0.62,
    bounds.y + bounds.height * 0.54,
  );
  await expect(page.locator(".mapStatus")).toContainText("MP");
  const lost = await canvas.evaluate((node) => {
    const gl = (node as HTMLCanvasElement).getContext("webgl2");
    const ext = gl?.getExtension("WEBGL_lose_context");
    ext?.loseContext();
    return !!ext;
  });
  expect(lost).toBe(true);
  await expect(page.locator(".country[data-terrain=ready]")).toBeVisible({
    timeout: 16000,
  });
  await expect(page.locator(".rideMeter")).toContainText(mp!.trim());
  expect(errors).toEqual([]);
});

test("3D winter rides between scouted banks, shares weather and fares with the painted map", async ({
  page,
}) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const w = startWorld(0),
    book = emptyBook(),
    b = navigation(w, 0).board;
  w.day = 22;
  w.patrols = [];
  w.map.forEach((v) => {
    if (v.kind !== "C") v.next = 30;
  });
  w.clearedSites = Object.fromEntries(
    [...b.extras].map(([id, v]) => [id, v.kind === "P" ? 1 : 29]),
  );
  const { west, east } = iceRoads(
    w,
    b,
    new Uint8Array(b.ids.length).fill(1),
  )[0];
  w.sides[0].seen = w.map.map((_, i) => i);
  w.sides[0].position = west;
  book.games[0] = w;
  await page.setViewportSize({ width: 1366, height: 818 });
  await seedWorld(page, book);
  const click = (name: string) =>
    button(page, name).first().click({ timeout: 8000 });
  await click("Kingdoms");
  await click("Resume · Day 22");
  await click("Explore in 3D");
  await expect(page.locator(".valleyWindow canvas")).toHaveAttribute(
    "data-valley",
    "ready",
    { timeout: 14000 },
  );
  await expect(button(page, "Map animation")).toContainText("Winter");
  await click("Zoom in");
  await click("Zoom in");
  await page.waitForTimeout(800);
  await click("Ice landing " + east);
  await expect(page.locator(".mapStatus")).toContainText(
    "Ice crossing · Thaw day 29 · 42 MP",
  );
  await page.screenshot({ path: ".cache/valleyWinter.jpg", quality: 94 });
  await click("Confirm");
  await expect(page.locator(".valleyMap .rideMeter")).toContainText(
    "208 / 250",
  );
  if (
    (await button(page, "Map animation").getAttribute("aria-pressed")) ===
    "true"
  )
    await click("Map animation");
  await click("Painted map");
  await expect(button(page, "Map animation")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await click("Ice landing " + west);
  await expect(page.locator(".dayRoute")).toContainText(
    "Ice crossing · Thaw day 29 · 42 today",
  );
  await page.screenshot({ path: ".cache/paintWinter.jpg", quality: 94 });
  expect(errors).toEqual([]);
});
test("3D freight follows production routes independently of the weekly supply caravan", async ({
  page,
}) => {
  test.setTimeout(50000);
  const w = startWorld(0, false, false, undefined, "Highroad", 2, true),
    gold = w.opening!.payroll,
    book = emptyBook();
  w.map[gold].owner = 0;
  w.map[19].owner = 0;
  w.sides[0].seen.push(19);
  trade(
    w,
    () => false,
    () => {},
  );
  expect(w.convoys?.some((c) => !c.side)).toBe(true);
  book.games[0] = w;
  await page.setViewportSize({ width: 1366, height: 818 });
  await seedWorld(page, book);
  const click = (name: string) =>
    button(page, name).first().click({ timeout: 8500 });
  await click("Kingdoms");
  await click("Resume · Day 1");
  await click("Explore in 3D");
  const canvas = page.locator(".valleyWindow canvas");
  await expect(canvas).toHaveAttribute("data-valley", "ready", {
    timeout: 14500,
  });
  await expect(canvas).toHaveAttribute("data-freight", "2");
  await click("Find supply caravan");
  await expect(page.locator(".mapStatus")).toContainText("Supply caravan");
  await expect(button(page, "Supply caravan")).toBeVisible();
  await expect(canvas).toHaveAttribute("data-carts", /[1-8]/);
  await page.waitForTimeout(850);
  await page.screenshot({ path: ".cache/valleyFreight.jpg", quality: 94 });
});

test("3D guide previews the tower and council without spending MP", async ({
  page,
}, info) => {
  test.setTimeout(45000);
  const book = emptyBook();
  book.games[0] = newCampaign(0, "grand", false, "GoldRoad");
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await seedWorld(page, book);
  const click = (name: string) =>
    button(page, name).first().click({ timeout: 8000 });
  await click("Kingdoms");
  await click("Resume · Day 1");
  await click("Explore in 3D");
  await expect(page.locator(".valleyWindow canvas")).toHaveAttribute(
    "data-valley",
    "ready",
    { timeout: 13000 },
  );
  const meter = page.locator(".rideMeter");
  const mp = await meter.innerText();
  await click("Travel guide");
  const guide = page.getByRole("dialog", { name: "Travel guide" });
  await guide.getByRole("button", { name: /Adventures/ }).click();
  await expect(
    guide.getByRole("button", { name: "Show Crown Arena" }),
  ).toContainText("Council seat");
  await page.screenshot({ path: info.outputPath("guide.jpg") });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(guide).toBeVisible();
  expect(
    await guide.evaluate((el) =>
      Array.from(el.querySelectorAll("section button")).every(
        (b) =>
          b.scrollHeight <= b.clientHeight + 1 &&
          b.scrollWidth <= b.clientWidth + 1,
      ),
    ),
  ).toBe(true);
  await page.screenshot({ path: info.outputPath("guide-phone.jpg") });
  await page.setViewportSize({ width: 1366, height: 818 });
  await click("Show Spiral Tower");
  const status = page.locator(".valleyMap .mapStatus");
  await expect(status).toContainText("Spiral Tower");
  await expect(meter).toHaveText(mp);
  await page.waitForTimeout(900);
  const towerPin = page.locator('.valleyPin[data-landmark="tower"]');
  await expect(towerPin).toBeInViewport();
  await page.screenshot({ path: info.outputPath("tower.jpg") });
  await status.getByRole("button", { name: "Spiral Tower" }).click();
  await expect(
    page.getByRole("dialog", { name: "Wars of Renown" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

for (const valley of [false, true]) {
  test(
    "Classic scouts preview a shorter ride in " + (valley ? "3D" : "the atlas"),
    async ({ page }) => {
      const w = startWorld(0),
        book = emptyBook();
      w.sides[1].position = 2273;
      w.sides[1].save.xp.fill(10000);
      book.games[0] = w;
      await seedWorld(page, book);
      await button(page, "Kingdoms").click();
      await button(page, "Resume · Day 1").click();
      if (valley) {
        await button(page, "Explore in 3D").click();
        await expect(page.locator(".valleyWindow canvas")).toHaveAttribute(
          "data-valley",
          "ready",
          { timeout: 13000 },
        );
      }
      const target = page
        .locator(
          valley
            ? 'button.valleyPin[data-valley-pin="9"]'
            : '.mapPlace[data-site="9"]',
        )
        .first();
      await target.press("Enter");
      const warning = page.getByLabel("Interception risk");
      await expect(warning).toContainText("Outmatched");
      await button(page, "Preview shorter ride").click();
      await expect(warning).toHaveCount(0);
      await expect(button(page, /Lead army 1/)).toContainText("250 MP");
      await target.press("Enter");
      await warning.getByTitle("Inspect rival company").click();
      await expect(page.getByLabel("Scouting report")).toContainText(
        "Outmatched",
      );
      await expect(page.locator(".mapStatus .matchForecast")).toContainText(
        "Outmatched",
      );
    },
  );
}

for (const valley of [false, true])
  test(
    "Gear hunt roads preview a first clear without spending AP or MP in " +
      (valley ? "3D" : "the atlas"),
    async ({ page }) => {
      const w = startWorld(0),
        book = emptyBook();
      book.games[0] = w;
      await seedWorld(page, book);
      await button(page, "Kingdoms").click();
      await button(page, "Resume · Day 1").click();
      if (valley) {
        await button(page, "Explore in 3D").click();
        await expect(page.locator(".valleyWindow canvas")).toHaveAttribute(
          "data-valley",
          "ready",
          { timeout: 13000 },
        );
      }
      await button(page, /Gear hunts · 1 of 1/).click();
      const panel = page.getByRole("dialog", { name: "Gear hunts" });
      await expect(panel.locator(".huntRoad")).toHaveCount(1);
      await expect(panel).toContainText("318 MP · Arrival day 2");
      await expect(panel).toContainText("Sunderspark · next victory");
      await expect(panel.getByRole("button", { name: /Replay/ })).toHaveCount(
        0,
      );
      await page.screenshot({ path: ".cache/road-" + valley + ".jpg" });
      await button(page, "Show West Ancient Forge on map").click();
      await expect(panel).not.toBeVisible();
      await expect(page.locator(".warOrders .destination")).toContainText(
        "West Ancient Forge",
      );
      await expect(button(page, /Gear hunts · 1 of 1/)).toBeVisible();
      await expect(page.locator(".turnDock")).toContainText("250 MP");
    },
  );

test("Gear hunt roads pin a dragon relic across reloads without resetting the guarantee", async ({
  page,
}) => {
  const w = startWorld(0),
    book = emptyBook(),
    p = w.sides[0];
  const lair = w.map.findIndex((v) => v.kind === "D");
  p.firstClears = [lair];
  p.save.hoard = { wins: 4, misses: 3 };
  book.games[0] = w;
  await seedWorld(page, book);
  const resume = async () => {
    await button(page, "Kingdoms").click();
    await button(page, "Resume · Day 1").click();
    await button(page, /Gear hunts · 1 of 1/).click();
  };
  await resume();
  const panel = page.getByRole("dialog", { name: "Gear hunts" });
  const summary = panel.locator(".huntRelic summary");
  await expect(summary).toContainText("Cinder Signet · within 5 wins");
  await summary.click();
  await button(page, "Coalheart").click();
  await expect(summary).toContainText("Cinder Signet");
  await button(page, "Target Coalheart").click();
  await expect(summary).toContainText("Coalheart · within 5 wins");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() => panel.evaluate((el) => el.scrollWidth - el.clientWidth))
    .toBeLessThanOrEqual(1);
  await summary.scrollIntoViewIfNeeded();
  const images = panel.locator(".huntRelic img");
  await expect(images).toHaveCount(5);
  await images.evaluateAll((nodes) =>
    Promise.all(nodes.map((el) => (el as HTMLImageElement).decode())),
  );
  await page.screenshot({ path: ".cache/road-pin.jpg" });
  await page.reload();
  await resume();
  await expect(summary).toContainText("Coalheart · within 5 wins");
  await summary.click();
  await button(page, "Return to automatic").click();
  await expect(summary).toContainText("Cinder Signet · within 5 wins");
});

for (const width of [390, 1366])
  test(
    "Wars of Renown equips spares and saves the choice after defeat at " +
      width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const w = newCampaign(0, "renown", false),
        book = emptyBook(),
        [p, r] = w.sides;
      p.save.gold = 240;
      p.save.ore = 4;
      p.save.gear = [
        ...p.save.team.map((owner) => ({
          ...makeGear(6, 1, 2, 1, weaponFor(owner)),
          owner,
        })),
        makeGear(2, 2, 3, 2),
      ];
      r.position = 19;
      r.save.xp.fill(xpAtLevel(r.save, 40));
      w.pending = { type: "field", at: 19, attacker: 0 };
      book.games[0] = w;
      await seedWorld(page, book);
      await button(page, "Kingdoms").click();
      await button(page, "Resume · Day 1").click();
      await playOut(page);
      const panel = page.getByRole("region", { name: /Regroup Company I/ });
      await expect(panel).toBeVisible();
      await expect(
        page.getByText(/Gear lost · 4 · Replacements fitted · 8/),
      ).toBeVisible();
      await expect(panel).toContainText("Wounds heal by day 5");
      await expect(panel).toContainText("Day 2 · Projected MP left · 0");
      await expect(button(page, /Rally the watch/)).toBeDisabled();
      await panel.scrollIntoViewIfNeeded();
      expect(
        await panel.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThan(2);
      await page.screenshot({
        path: ".cache/renown-regroup-" + width + ".jpg",
      });
      await button(page, /Hire surgeons/).click();
      await expect(page.locator(".rallied")).toContainText("Regeneration");
      await page.reload();
      await button(page, "Kingdoms").click();
      await button(page, "Resume · Day 1").click();
      await expect(page.locator(".rallied")).toContainText("Regeneration");
      await expect(button(page, /Hire surgeons/)).toHaveCount(0);
      await expect(page.getByLabel("Gold 0")).toBeVisible();
    },
  );

for (const width of [390, 1366])
  test(
    "Kingdoms rearmament · review, buy and reload at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const w = newCampaign(0, "renown", false, "Ridge");
      const book = emptyBook(),
        p = w.sides[0];
      const initial = 12000;
      p.save.gold = initial;
      p.save.ore = 1;
      p.save.gear = [];
      p.retreats = {
        0: {
          at: p.position,
          until: w.day + 2,
          squad: [...p.save.team],
          lost: { day: w.day, against: 0, captain: w.sides[1].save.team[0] },
        },
      };
      book.games[0] = w;
      await seedWorld(page, book);
      const resume = async () => {
        await button(page, "Kingdoms").click();
        await button(page, "Resume · Day 1").click();
      };
      await resume();
      const open = button(page, /Rearm Company I/);
      const panel = page.getByRole("dialog", { name: "Rearm Company I" });
      await open.click();
      await expect(panel).toBeVisible();
      await expect(panel.locator(".face")).toHaveCount(4);
      await expect(panel.locator(".gearArt")).toHaveCount(8);
      await expect(panel).toContainText("Buy 96 ore");
      await expect(panel.getByRole("status")).toContainText(
        "0 → 8 / 28 equipped",
      );
      await panel.getByRole("button", { name: /Four per knight/ }).click();
      await expect(panel.locator(".gearArt")).toHaveCount(16);
      await expect(panel).toContainText("Buy 192 ore");
      await expect(panel.getByRole("status")).toContainText(
        "0 → 16 / 28 equipped",
      );
      expect(
        await panel
          .locator(".rearmBody")
          .evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThan(2);
      await page.screenshot({
        path: ".cache/relief-" + width + ".jpg",
        quality: 94,
      });
      await page.keyboard.press("Escape");
      await expect(panel).toHaveCount(0);
      await expect(
        page.getByLabel("Gold " + initial, { exact: true }),
      ).toBeVisible();
      await open.click();
      const confirm = panel.getByRole("button", { name: /Forge & equip/ });
      const cost = Number((await confirm.innerText()).replace(/[^0-9]/g, ""));
      expect(cost).toBeGreaterThan(1600);
      await confirm.click();
      await expect(open).toHaveCount(0);
      await expect(
        page.getByText("Company I rearmed", { exact: true }),
      ).toBeVisible();
      await expect(
        page.getByLabel("Gold " + (initial - cost), { exact: true }),
      ).toBeVisible();
      await expect(button(page, /Hire surgeons/)).toBeVisible();
      await page.reload();
      await resume();
      await expect(
        page.getByText("Company I rearmed", { exact: true }),
      ).toBeVisible();
      await expect(
        page.getByLabel("Gold " + (initial - cost), { exact: true }),
      ).toBeVisible();
      await expect(open).toHaveCount(0);
      await expect(
        page.getByText(/Armor & weapons · 8\/28 equipped/),
      ).toBeVisible();
    },
  );

test("Kingdoms rearmament · sell surplus ore only on confirmation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const w = startWorld(4, false, false, undefined, "River", 2, true);
  const p = w.sides[0],
    book = emptyBook();
  p.save.gold = 401;
  p.save.ore = 729;
  p.save.gear = [];
  p.fieldLosses = {
    0: {
      day: 1,
      against: 0,
      captain: w.sides[1].save.team[0],
      post: { at: p.position, squad: [...p.save.team] },
    },
  };
  book.last = 4;
  book.games[4] = w;
  await seedWorld(page, book);
  await button(page, "Kingdoms").click();
  await page.locator(".paintedRealms button").nth(4).click();
  await button(page, "Resume · Day 1").click();
  await button(page, /Rearm Company I/).click();
  const panel = page.getByRole("dialog", { name: "Rearm Company I" });
  const confirm = panel.getByRole("button", { name: /Forge & equip/ });
  await expect(confirm).toBeDisabled();
  await panel.getByRole("checkbox", { name: /Sell .*surplus ore/ }).check();
  await expect(confirm).toBeEnabled();
  await page.screenshot({ path: ".cache/relief-ore.jpg", quality: 94 });
  await page.keyboard.press("Escape");
  await expect(page.getByLabel("Gold 401", { exact: true })).toBeVisible();
  await button(page, /Rearm Company I/).click();
  await expect(confirm).toBeDisabled();
  await panel.getByRole("checkbox", { name: /Sell .*surplus ore/ }).check();
  await confirm.click();
  await expect(
    page.getByText("Company I rearmed", { exact: true }),
  ).toBeVisible();
  await expect(button(page, /Hire surgeons/)).toHaveCount(0);
});
