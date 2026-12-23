import { test, expect, type Page } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { emptyBook, type World } from "../src/kingdom/world";
import { carryStory } from "../src/kingdom/dynasty";
import { decideTrail, tracks } from "../src/kingdom/gareth";
import { garethLetters, garethLines } from "../src/kingdom/garethLines";
import { recording } from "../src/kingdom/reading";

async function resume(page: Page, w?: World) {
  if (w) {
    const book = emptyBook();
    book.games[w.chapter] = w;
    book.last = w.chapter;
    await seedWorld(page, book);
  }
  await page.reload();
  await page
    .getByRole("button", { name: /^Continue ·/ })
    .first()
    .click();
}
const atStone = () => {
  const w = newCampaign(2, "grand", false, "Waystone");
  w.day = 2;
  w.sides[0].position = tracks.trace;
  w.map[tracks.trace].owner = 0;
  decideTrail(w, "trace");
  return w;
};
test("Gareth leads a playable search from the council to the mine and the sleds", async ({
  page,
}) => {
  test.setTimeout(80000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto("/#gareth");
  await expect(page.locator(".oakStage canvas")).toHaveAttribute(
    "data-model",
    "blender",
    { timeout: 18000 },
  );
  await page.getByText("Accept the truce").click();
  await expect(page.locator(".storyReader")).toHaveAttribute(
    "data-speaker",
    "2",
  );
  await expect(page.locator(".storyReader")).toHaveAttribute(
    "data-state",
    "speaking",
    { timeout: 10000 },
  );
  await page.getByLabel("Pause narration").click();
  await page.getByLabel("Resume narration").click();
  await page.getByText("Show Starbridge on map").click();
  const notice = page.locator(".wolfNotice");
  const travel = page.locator(".destination .royalAction");
  await expect(page.locator(".wolfTrail")).toContainText("By day 8", {
    timeout: 15000,
  });
  await expect(page.locator(".sceneLoading.survey")).toHaveCount(0, {
    timeout: 15000,
  });
  await travel.click();
  await expect(notice).toContainText("Choose a trail", { timeout: 12000 });
  await notice.click();
  await page.getByText("Warn the sleds", { exact: true }).click();
  await page.getByText("Show Ravenfell on map").click();
  await expect(page.locator(".destination h2").first()).toContainText(
    "Ravenfell",
  );
  await travel.click();
  await expect(notice).toContainText("Ravenfell", { timeout: 12000 });
  await page.locator(".endTurn").click();
  await expect(notice).toContainText("Ravenfell", { timeout: 20000 });
  await notice.click();
  await expect(page.locator(".oakTop")).toContainText("Day 3");
  await page.getByText("Show Ravenfell on map").click();
  await travel.click();
  await expect(notice).toContainText("Eleven sleds", { timeout: 12000 });
  await notice.click();
  await expect(page.locator(".oakActions")).toContainText("2 of 2");
  await page.getByText("Two sets of tracks").click();
  await expect(page.getByText("Hunt the toll keeper")).toHaveCount(0);
  await page.getByText("Back to council").click();
  await page.getByText("Exit trial").click();
  await expect(
    page.getByRole("button", { name: "Kingdoms", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
test("A silent phone campaign keeps the selected pursuit on reload and rehearsal exit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => localStorage.setItem("oathbound.sound", "0"));
  await resume(page, atStone());
  await page.locator(".wolfNotice").click();
  await expect(page.locator(".oakPortrait")).toBeVisible();
  await expect(page.locator(".storyReader")).toHaveAttribute(
    "data-state",
    "silent",
  );
  await page.getByText("Hunt the toll keeper").click();
  await expect(page.locator(".oakCopy h1")).toHaveText("Follow the iron heels");
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await resume(page);
  await expect(page.locator(".wolfNotice")).toContainText("Ravenbury");
  await page.goto("/#gareth");
  await page.reload();
  await page.getByText("Exit trial").click();
  await page
    .getByRole("button", { name: /^Continue ·/ })
    .first()
    .click();
  await expect(page.locator(".wolfNotice")).toContainText("Ravenbury");
});
test("Gareth speaks the enclosure before the ordinary Chapter IV letter", async ({
  page,
}) => {
  const w = atStone();
  w.day = 10;
  w.milestone = { start: 2, state: "late" };
  w.winner = 0;
  const next = newCampaign(3, "grand", false, "Leaf");
  expect(carryStory(next, w, next.sides[0].save.team[0])).toBe(true);
  next.seenScenes = [];
  await resume(page, next);
  const story = page.getByRole("dialog", { name: "Campaign story" });
  await expect(story).toContainText(garethLetters.late[0]);
  await expect(story.locator(".storyReader")).toHaveAttribute(
    "data-speaker",
    "2",
  );
  await story.getByText("Read the letter").click();
  await expect(story).toContainText("A letter from");
  await story.getByText("Read prologue").click();
  await expect(story).not.toContainText("A letter from");
});
test("All 22 new lines decode and have sound", async ({ page }) => {
  await page.goto("/");
  const urls = [
    ...Object.values(garethLines),
    ...Object.values(garethLetters),
  ].flatMap(([, quote, text]) => [recording(quote, 2), recording(text)]);
  expect(new Set(urls).size).toBe(22);
  expect(
    await page.evaluate(async (urls) => {
      const ctx = new OfflineAudioContext(1, 44100, 44100);
      for (const url of urls) {
        const buf = await ctx.decodeAudioData(
          await (await fetch(url)).arrayBuffer(),
        );
        if (
          buf.duration < 1 ||
          !buf.getChannelData(0).some((v) => Math.abs(v) > 0.04)
        )
          return url;
      }
      return "ok";
    }, urls),
  ).toBe("ok");
});

test("Winning the Emerald Court delivers the drivers’ reply after the dynasty letter", async ({
  page,
}) => {
  const w = atStone();
  w.milestone = { start: 2, state: "safe", route: "warn", teams: 0 };
  w.winner = 0;
  const next = newCampaign(3, "grand", false, "Leaf");
  expect(carryStory(next, w, next.sides[0].save.team[0])).toBe(true);
  next.winner = 0;
  next.seenScenes = [0, 1, 2];
  const book = emptyBook();
  book.games[3] = next;
  book.last = 3;
  await seedWorld(page, book);
  await page.reload();
  await page.getByRole("button", { name: "Kingdoms", exact: true }).click();
  await page
    .getByRole("button", { name: "The Emerald Court", exact: true })
    .click();
  await page.getByRole("button", { name: "Dynasty", exact: true }).click();
  await page.getByText("Replay epilogue").click();
  const story = page.getByRole("dialog", { name: "Campaign story" });
  await story.getByText("Continue").click();
  await story.getByText("Read the reply").click();
  await story.getByText("Read the postscript").click();
  await expect(story).toContainText(garethLetters.safe[2]);
  await expect(story.locator(".storyReader")).toHaveAttribute(
    "data-speaker",
    "narrator",
  );
  await story.getByText("Close scene").click();
  await expect(story).toHaveCount(0);
});

test.describe("Interrupted council", () => {
  test.use({ serviceWorkers: "block" });
  test("the portrait stays playable and Retry 3D restores the same decision", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    let calls = 0;
    await page.route("**/knights/2.glb", (route) =>
      ++calls === 1 ? route.abort("failed") : route.continue(),
    );
    await page.goto("/#gareth");
    const retry = page.getByRole("button", { name: "Retry 3D" });
    await expect(retry).toBeVisible({ timeout: 15000 });
    await expect(page.locator(".oakPortrait")).toBeVisible();
    await page.getByText("Accept the truce").click();
    await expect(retry).toBeVisible();
    await expect(page.locator(".oakCopy h1")).toHaveText("The wolf’s nose");
    await retry.click();
    const actor = page.locator(".oakStage canvas");
    await expect(actor).toHaveAttribute("data-model", "blender", {
      timeout: 15000,
    });
    await expect(actor).toHaveCSS("opacity", "1");
    await expect(retry).toHaveCount(0);
    await page.getByText("The false milestone").click();
    await page.getByText("Back to council").click();
    await expect(page.getByText("Show Starbridge on map")).toBeVisible();
    await actor.dispatchEvent("webglcontextlost");
    await expect(retry).toBeVisible();
    await retry.click();
    await expect(actor).toHaveCSS("opacity", "1");
    await expect(page.getByText("Show Starbridge on map")).toBeVisible();
    expect(calls).toBe(2);
    expect(errors).toEqual([]);
  });
});
