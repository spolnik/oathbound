import { campaign } from "../src/kingdom/realms";
import { chapters } from "../src/game";
import { test, expect, type Page } from "@playwright/test";
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
async function open(page: Page) {
  await page.goto("/");
  await button(page, "Begin the King’s Road").click();
  await expect(
    page.getByRole("dialog", { name: "Campaign story" }),
  ).toBeVisible();
}

test("the chronicler reads only the visible page and releases the mixer on skip", async ({
  page,
}, info) => {
  // Observe the real decoded MP3 sources, excluding the short procedural ambient loops.
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    const takes: AudioBufferSourceNode[] = [];
    Object.assign(window, { takes });
    AudioBufferSourceNode.prototype.start = function (
      ...args: Parameters<typeof start>
    ) {
      if (!this.loop && (this.buffer?.duration ?? 0) > 5) {
        takes.push(this);
        this.addEventListener(
          "ended",
          () => takes.splice(takes.indexOf(this), 1),
          { once: true },
        );
      }
      return start.apply(this, args);
    };
  });
  const playing = () =>
    page.evaluate(() => {
      const nodes = (window as Window & { takes: AudioBufferSourceNode[] })
        .takes;
      return nodes.map((n) => Math.round(n.buffer!.duration));
    });
  await open(page);
  await expect.poll(playing).toEqual([13]);
  await page.screenshot({ path: info.outputPath("prologue.jpg") });
  await button(page, "Pause narration").click();
  await expect.poll(playing).toEqual([]);
  await button(page, "Resume narration").click();
  await expect.poll(playing).toEqual([13]);
  await button(page, "Continue").click();
  await expect(page.locator(".storyReader")).toHaveAttribute(
    "data-speaker",
    "8",
  );
  await expect.poll(playing).toEqual([5]);
  await expect(button(page, "Replay narration")).toBeVisible({ timeout: 9500 });
  await button(page, "Replay narration").click();
  await expect.poll(playing).toEqual([5]);
  await button(page, "Skip story").click();
  await expect.poll(playing).toEqual([]);
});

test("narrator mute survives continue and reload without muting game audio", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/story/")) requests.push(r.url());
  });
  await open(page);
  await expect(button(page, "Pause narration")).toBeVisible();
  await page.screenshot({ path: info.outputPath("phone.jpg") });
  await button(page, "Mute narrator").click();
  await button(page, "Continue").click();
  await expect(button(page, "Enable narrator")).toBeVisible();
  await page.reload();
  await page
    .getByRole("button", { name: /Continue · The King's Road/ })
    .click();
  await expect(button(page, "Enable narrator")).toBeVisible();
  expect(requests).toHaveLength(1);
  await button(page, "Enable narrator").click();
  await expect(button(page, "Pause narration")).toBeVisible();
  expect(requests).toHaveLength(2);
  await page.keyboard.press("Escape");
  await expect(page.locator(".storyReader")).toHaveCount(0);
});

test("a missing recording can be retried and slow audio never holds a page open", async ({
  page,
}) => {
  await page.route("**/story/*.mp3", (r) => r.abort(), { times: 1 });
  await open(page);
  await button(page, "Retry narration").click();
  await expect(button(page, "Pause narration")).toBeVisible();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/story/*.mp3", async (r) => {
    await gate;
    await r.continue();
  });
  const request = page.waitForRequest("**/story/*.mp3");
  await button(page, "Continue").click();
  await request;
  try {
    await button(page, "Take command").click();
    await expect(page.locator(".storyReader")).toHaveCount(0);
  } finally {
    release();
  }
});

test("a muted game opens the story silently", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("oathbound.sound", "0"));
  const lines: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/story/")) lines.push(r.url());
  });
  await open(page);
  await expect(page.getByText("Game muted")).toBeVisible();
  await button(page, "Continue").click();
  await button(page, "Take command").click();
  expect(lines).toHaveLength(0);
});

test(
  "preview reads both pages of all six prologues",
  { tag: "@workshop" },
  async ({ page }) => {
    const tracks = new Set<string>();
    page.on("response", (response) => {
      if (response.ok() && response.url().includes("/story/"))
        tracks.add(response.url());
    });
    await page.goto("/scripts/chronicle.html");
    for (const [i, chapter] of chapters.entries()) {
      await page.getByRole("button", { name: new RegExp(chapter) }).click();
      await expect(button(page, "Pause narration")).toBeVisible();
      await expect(page.locator(".storyReader")).toHaveAttribute(
        "data-speaker",
        "narrator",
      );
      await button(page, "Continue").click();
      await expect(button(page, "Pause narration")).toBeVisible();
      await expect(page.locator(".storyReader")).toHaveAttribute(
        "data-speaker",
        String(campaign[i].enemy),
      );
      await button(page, "Take command").click();
    }
    expect(tracks.size).toBe(12);
  },
);
