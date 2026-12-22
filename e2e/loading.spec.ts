import { test, expect, type Page } from "@playwright/test";

// Release requests only after checking what a player on a cold cache sees.
const entry = /\/(?:src\/main\.tsx|assets\/index-[\w-]+\.js)(?:\?.*)?$/;
async function hold(page: Page, glob: string | RegExp) {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(glob, async (route) => {
    await gate;
    await route.continue();
  });
  return release;
}

test("a missing entry module offers a retry without clearing data", async ({
  page,
}) => {
  await page.route(entry, (route) => route.abort(), { times: 1 });
  await page.goto("/");
  await page.getByRole("link", { name: /Try again/ }).click();
  await expect(page.getByRole("button", { name: "New game" })).toBeVisible();
});
test("first boot and a slow Gallery keep their artwork until the right knight arrives", async ({
  page,
}) => {
  const boot = await hold(page, entry);
  await page.goto("/", { waitUntil: "commit" });
  await expect(page.locator("#vigil")).toBeVisible();
  await expect(page.locator("#vigil")).toContainText("Opening the chronicle");
  boot();
  await page.getByRole("button", { name: "New game" }).click();
  await expect(page.locator("#vigil")).toHaveCount(0);
  await page.getByText("Gallery", { exact: true }).click();
  const models = await hold(page, "**/knights/*.glb");
  await page.getByText("3D model", { exact: true }).click();
  const poster = page.locator(".modelPoster .fullKnight");
  await expect(poster).toBeVisible();
  await page.getByRole("button", { name: /Rowan Uncommon/ }).click();
  await expect(poster).toHaveAttribute("aria-label", "Rowan in armor");
  await expect(page.locator(".loadingBadge")).toContainText("Rowan");
  await page.screenshot({
    path: ".cache/cold-gallery.jpg",
    animations: "disabled",
  });
  models();
  const canvas = page.locator(".artViewport canvas");
  await expect(canvas).toHaveAttribute("data-model", "blender", {
    timeout: 15000,
  });
  await expect(canvas).toHaveAccessibleName(/Rowan in 3D/);
  await expect(poster).toHaveCount(0);
  await expect(canvas).toHaveCSS("opacity", "1");
});
test("delayed summons show the helm portrait, then the live ceremony while recruits travel", async ({
  page,
}) => {
  const helm = await hold(page, "**/helm.glb");
  const arrivals = await hold(page, "**/knights/*.glb");
  await page.goto("/");
  await page.getByText("Try summoning", { exact: true }).click();
  await expect(page.locator(".seraphPortrait")).toBeVisible();
  await page.screenshot({ path: ".cache/cold-summon.jpg" });
  helm();
  await expect(page.locator(".seraphPortrait")).toHaveCount(0, {
    timeout: 15000,
  });
  await page.getByRole("button", { name: "Summon ×1", exact: true }).click();
  await expect(page.getByText("Gathering the company…")).toBeVisible();
  arrivals();
  await expect(page.locator(".arrivalNames h2")).toBeVisible({
    timeout: 15000,
  });
  await expect(page.locator(".loadingBadge")).toHaveCount(0);
});
test("skipping a ten-pull while models load leaves the drawn cards intact", async ({
  page,
}) => {
  const arrivals = await hold(page, "**/knights/*.glb");
  await page.goto("/");
  await page.getByText("Try summoning", { exact: true }).click();
  await expect(page.locator(".seraphPortrait")).toHaveCount(0, {
    timeout: 15000,
  });
  await page.getByRole("button", { name: "Summon ×10", exact: true }).click();
  await expect(page.getByText("Gathering the company… 0/10")).toBeVisible({
    timeout: 15000,
  });
  await page.getByRole("button", { name: "Skip", exact: true }).click();
  const cards = page.locator(".oathCard b");
  await expect(cards).toHaveCount(10);
  const original = await cards.allTextContents();
  arrivals();
  await page.getByRole("button", { name: "Replay", exact: true }).click();
  await expect(page.locator(".arrivalNames h2").first()).toBeVisible({
    timeout: 20000,
  });
  await page.getByRole("button", { name: "Skip", exact: true }).click();
  await expect(cards).toHaveText(original);
  await expect(page.locator(".loadingBadge")).toHaveCount(0);
});

async function visitRealm(page: Page, castle = false) {
  await page.goto("/");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Begin the King’s Road");
  await click("Skip story");
  if (castle) await click("Castle");
}
test("a cold realm shows the correct landscape, including reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  const ground = await hold(page, "**/atlas/ground.webp");
  await visitRealm(page);
  const survey = page.locator(".survey");
  await expect(survey).toBeVisible();
  await expect(survey.locator(".watchSeal")).toBeVisible();
  await page.screenshot({ path: ".cache/cold-map.jpg" });
  ground();
  await expect(survey).toHaveCount(0, { timeout: 15000 });
});
test("the castle waits for textures and the first painted frame even when its kit loads first", async ({
  page,
}) => {
  const masonry = await hold(page, "**/masonry.webp");
  await visitRealm(page, true);
  const canvas = page.locator(".capitalView canvas");
  await expect(canvas).toHaveAttribute("data-kit", "ironhold", {
    timeout: 15000,
  });
  await expect(page.locator(".capitalCurtain")).toBeVisible();
  await expect(canvas).not.toHaveAttribute("data-terrain", "ready");
  await page.screenshot({ path: ".cache/cold-castle.jpg" });
  masonry();
  await expect(canvas).toHaveAttribute("data-terrain", "ready", {
    timeout: 15000,
  });
  await expect(page.locator(".capitalCurtain")).toHaveCount(0);
});
test("a missing castle texture resolves into the illustrated city", async ({
  page,
}) => {
  await page.route("**/masonry.webp", (r) => r.abort());
  await visitRealm(page, true);
  await expect(page.locator(".capitalPainting")).toHaveAttribute(
    "data-terrain",
    "ready",
    { timeout: 15000 },
  );
  await expect(page.locator(".capitalCurtain")).toHaveCount(0);
});

test("Knights shows the equipped hero's portrait while the mesh downloads", async ({
  page,
}) => {
  const models = await hold(page, "**/knights/*.glb");
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).click();
  await page.getByText("Knights", { exact: true }).click();
  await page.getByRole("button", { name: "3D", exact: true }).click();
  await expect(page.locator(".loadingBadge")).toBeVisible();
  await expect(page.locator(".fullKnight[role=img]")).toBeVisible();
  await page.screenshot({ path: ".cache/cold-dressing.jpg" });
  models();
  await expect(page.locator(".fullKnight.fitted canvas")).toHaveCSS(
    "opacity",
    "1",
    { timeout: 15000 },
  );
  await expect(page.locator(".loadingBadge")).toHaveCount(0);
});
test("a cold battle keeps its preparation screen while the party loads", async ({
  page,
}) => {
  const models = await hold(page, "**/knights/*.glb");
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).click();
  await page.getByText("Begin battle").click();
  await expect(page.locator(".battleLoading")).toBeVisible();
  await page.screenshot({ path: ".cache/cold-battle.jpg" });
  models();
  await expect(page.locator(".battleLoading")).toHaveCount(0, {
    timeout: 15000,
  });
  await expect(page.getByLabel("3D battlefield")).toBeVisible();
});

test("a missing ground texture falls back to a playable generated field", async ({
  page,
}) => {
  await page.route("**/battlefields/road.webp", (route) => route.abort());
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).click();
  await page.getByText("Begin battle").click();
  await expect(page.locator(".field canvas")).toHaveAttribute(
    "data-surface",
    "generated",
    { timeout: 15000 },
  );
  await expect(page.locator(".unitHud").first()).toBeVisible();
  await expect(page.locator(".battleLoading")).toHaveCount(0);
});
test("a delayed battlefield texture keeps the illustrated loader visible", async ({
  page,
}) => {
  const terrain = await hold(page, "**/battlefields/road.webp");
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).click();
  const wait = page.waitForRequest("**/battlefields/road.webp");
  await page.getByText("Begin battle").click();
  await wait;
  await expect(page.locator(".battleLoading")).toBeVisible();
  terrain();
  await expect(page.locator(".field canvas")).toHaveAttribute(
    "data-surface",
    "road",
    { timeout: 15000 },
  );
  await expect(page.locator(".battleLoading")).toHaveCount(0);
});

test("a slow chapter surface arrives over a playable map without resetting the camera", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const release = await hold(page, "**/terrain-0.webp");
  await visitRealm(page);
  const relief = page.locator(".highlands[data-relief]");
  await expect(relief).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".survey")).toHaveCount(0);
  await expect(page.locator(".mapDetail[data-painted]")).toBeVisible();
  await page.getByLabel("Zoom in", { exact: true }).click();
  const camera = await page.locator(".overland").getAttribute("style");
  await expect(relief).not.toHaveAttribute("data-province", "0");
  release();
  await expect(relief).toHaveAttribute("data-province", "0");
  await expect(relief).toBeVisible();
  await expect(page.locator(".overland")).toHaveAttribute("style", camera!);
});

test("retry interrupted map art without reloading the campaign", async ({
  page,
}) => {
  await page.route("**/atlas/ground.webp", (r) => r.abort(), { times: 1 });
  await visitRealm(page);
  await page.getByRole("button", { name: "Retry map" }).click();
  await expect(page.locator(".survey")).toHaveCount(0, { timeout: 15000 });
  await expect(
    page.getByRole("button", { name: "Castle", exact: true }),
  ).toBeVisible();
});
