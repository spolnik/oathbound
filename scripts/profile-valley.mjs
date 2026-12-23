// Sample actual WebGL draws from the game's fully scouted Grand map.
// Start the development server on 5181. This runs in an isolated profile.
import { chromium } from "playwright";
import { trackValley, travel } from "./valley-travel.mjs";
const [preset = "Balanced", width = "1366", height = "840"] =
  process.argv.slice(2);
if (!["Performance", "Balanced", "Cinematic"].includes(preset))
  throw Error("Unknown graphics preset");
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({
    viewport: { width: Number(width), height: Number(height) },
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.addInitScript((mode) => {
    localStorage.setItem("oathbound.graphics", mode);
    // Record the actual first composed frame. Locator polling can finish
    // considerably later, especially during an animated camera transition.
    const ready = new MutationObserver((changes) => {
      if (
        !changes.some(
          (c) =>
            c.target.dataset.valley === "ready" &&
            c.target.closest(".valleyWindow"),
        )
      )
        return;
      window.firstValleyFrame = performance.now();
      ready.disconnect();
    });
    ready.observe(document, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-valley"],
    });
    const proto = WebGL2RenderingContext.prototype;
    const stats = (window.valleyProfile = {
      draws: 0,
      triangles: 0,
      frames: [],
      bufferBytes: 0,
    });
    // Cumulative bufferData requests for this page. Replacements count
    // again. Textures and driver allocations are outside this metric.
    const allocate = proto.bufferData;
    proto.bufferData = function (...args) {
      if (this.canvas.closest?.(".valleyWindow")) {
        const [, source, , offset = 0, length] = args;
        const stride = source?.BYTES_PER_ELEMENT ?? 1;
        stats.bufferBytes +=
          typeof source === "number"
            ? source
            : length
              ? length * stride
              : (source?.byteLength ?? 0) - offset * stride;
      }
      return allocate.apply(this, args);
    };
    for (const name of [
      "drawArrays",
      "drawElements",
      "drawArraysInstanced",
      "drawElementsInstanced",
    ]) {
      const draw = proto[name];
      proto[name] = function (...args) {
        if (this.canvas.closest?.(".valleyWindow")) {
          if (!stats.draws) stats.start = performance.now();
          stats.draws++;
          const count = args[name.startsWith("drawElements") ? 1 : 2];
          if (args[0] === this.TRIANGLES)
            stats.triangles +=
              (count * (name.endsWith("Instanced") ? args.at(-1) : 1)) / 3;
          stats.end = performance.now();
        }
        return draw.apply(this, args);
      };
    }
    function tick(t) {
      if (stats.draws)
        stats.frames.push({
          t,
          start: stats.start,
          end: stats.end,
          draws: stats.draws,
          triangles: stats.triangles,
          span: stats.end - stats.start,
        });
      stats.draws = stats.triangles = 0;
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }, preset);
  const town = process.argv.includes("--town");
  const repairs = process.argv.includes("--repairs");
  const epic = repairs || process.argv.includes("--epic");
  const direct = process.argv.includes("--direct");
  const tours = process.argv.includes("--travel");
  const seed = tours ? process.env.VALLEY_SEED?.trim() || "Irongate" : "Irongate";
  const chapterArg = process.argv.find((a) => a.startsWith("--chapter="));
  const chapter =
    chapterArg === undefined ? 0 : Number(chapterArg.split("=")[1]);
  if (
    chapterArg !== undefined &&
    (!tours || !/^--chapter=[0-5]$/.test(chapterArg))
  )
    throw Error("Use --chapter=0 through --chapter=5 with --epic --travel");
  if (tours) {
    if (!epic || repairs || direct)
      throw Error("Use --travel with --epic and no other scenario");
    await page.addInitScript(trackValley);
  }
  if (direct && !epic) throw Error("--direct requires --epic");
  if (town && epic) throw Error("Choose one valley scenario");
  await page.goto("http://localhost:5181/" + (town || epic ? "" : "#wonders"));
  if (!town && !epic)
    await page.locator("canvas[data-valley=ready]").waitFor({ timeout: 30000 });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  if (town || epic) {
    // Playwright launches a fresh browser profile. Use the same town and
    // calendar for all four samples so weather and neighbours stay fixed.
    await page.getByRole("button", { name: "Kingdoms", exact: true }).waitFor();
    await page.evaluate(
      async ({ epic, repairs, chapter, seed }) => {
        const { newCampaign } = await import("/src/kingdom/grandKingdoms.ts");
        const { emptyBook } = await import("/src/kingdom/world.ts");
        const { writeKingdoms } = await import("/src/storage.ts");
        const book = emptyBook(),
          w = epic
            ? newCampaign(chapter, "epic", false, seed, "story")
            : newCampaign(0, "grand", false, "Gatehouse");
        w.seenScenes = [0, 1, 2];
        if (epic) w.sides[0].seen = w.map.map((_, i) => i);
        else {
          w.sides[0].seen.push(15);
          w.map[15].owner = 0;
          w.day = 3;
        }
        if (repairs) {
          const { repairCapital } =
            await import("/src/kingdom/capitalRepairs.ts");
          w.sides[0].built = [0, 1, 2, 3, 4, 5, 6, 7, 8];
          w.sides[0].castleTier = 3;
          w.sides[0].upgrades = { 6: 3, 8: 2 };
          repairCapital(w, 0);
          Object.assign(w.map[15], { owner: 0, repairsUntil: 3 });
          Object.assign(w.map[28], { owner: 0, repairsUntil: 2 });
        }
        book.games[chapter] = w;
        book.last = chapter;
        await writeKingdoms(book);
      },
      { epic, repairs, chapter, seed },
    );
    if (direct)
      await page.evaluate(() =>
        localStorage.setItem("oathbound.campaignView", "valley"),
      );
    await page.reload();
    await page.evaluate(() => {
      document.addEventListener(
        "click",
        () => (window.resume = performance.now()),
        { capture: true, once: true },
      );
    });
    await page
      .getByRole("button", { name: /^Continue ·/ })
      .first()
      .click();
  }
  // Continue can still be painting the atlas when Playwright starts waiting
  // for the 3D control. Only the time after the delivered click measures
  // the transition the player experiences from a responsive map.
  if (!direct) {
    await page.evaluate(() => {
      window.start = performance.now();
      document.addEventListener(
        "click",
        () => {
          window.clicked = performance.now();
        },
        { capture: true, once: true },
      );
    });
    await click(town || epic ? "Explore in 3D" : "Challenge the court");
  }
  const canvas = page.locator(".valleyWindow canvas[data-valley=ready]");
  await canvas.waitFor({ timeout: 30000 });
  console.log(
    preset,
    width,
    height,
    await page.evaluate((direct) => {
      const now = window.firstValleyFrame;
      if (!now) throw Error("No valley frame observed");
      const elapsed = window.resume
        ? { continueToReadyMs: Math.round(now - window.resume) }
        : {};
      if (direct) {
        if (
          !window.resume ||
          performance
            .getEntriesByType("resource")
            .some((r) => r.name.includes("/atlas/wilds.webp"))
        )
          throw Error("Direct entry should bypass the painted map");
        return elapsed;
      }
      if (!window.clicked) throw Error("The entry click was never delivered");
      return {
        ...elapsed,
        waitingForClickMs: Math.round(window.clicked - window.start),
        clickToReadyMs: Math.round(now - window.clicked),
      };
    }, direct),
  );
  async function sample(view) {
    await page.waitForTimeout(1400);
    await page.evaluate(() => (window.valleyProfile.frames = []));
    await page.waitForTimeout(2500);
    const frames = await page.evaluate(() => window.valleyProfile.frames);
    const avg = (field) =>
      Math.round(
        frames.reduce((sum, f) => sum + f[field], 0) / (frames.length || 1),
      );
    const tail = (values) =>
      values.length
        ? +values
            .sort((a, b) => a - b)
            [Math.ceil(values.length * 0.95) - 1].toFixed(2)
        : null;
    const intervals = frames.slice(1).map((f, i) => f.t - frames[i].t);
    return {
      view,
      frames: frames.length,
      avgDraws: avg("draws"),
      avgTriangles: avg("triangles"),
      bufferMiB: await page.evaluate(
        () => +(window.valleyProfile.bufferBytes / 1048576).toFixed(2),
      ),
      p95FrameMs: tail(intervals),
      p95DrawSpanMs: tail(frames.map((f) => f.span)),
    };
  }
  const rows = [];
  if (tours) {
    console.log(
      "Epic journey",
      seed,
      chapter,
      await canvas.getAttribute("data-city"),
    );
    await travel(page, canvas, click, Number(process.env.TOURS ?? 5));
  } else if (repairs) {
    for (const [index, stage] of [
      "Ruins",
      "Scaffolding",
      "Restored",
    ].entries()) {
      if (index) await click("End turn");
      const state =
        index === 2
          ? ":not([data-repair])"
          : '[data-repair="' + (2 - index) + '"]';
      await page
        .locator('.valleyPin[data-kind="C"][data-owner="0"]' + state)
        .first()
        .waitFor({ state: "attached", timeout: 18000 });
      await canvas.waitFor();
      await click("Find home castle");
      const result = await sample(stage);
      if (!result.frames) throw Error("No valley frames during " + stage);
      rows.push(result);
    }
  } else if (epic) {
    rows.push(await sample("Epic river"));
    await page.getByRole("button", { name: /Diplomacy · 6/ }).click();
    await page.locator(".embassies .keepTerms").first().waitFor();
    rows.push(await sample("Diplomacy"));
    await click("Back to map");
    await canvas.waitFor();
    rows.push(await sample("Resumed"));
    if (rows[2].bufferMiB > rows[0].bufferMiB + 0.1)
      throw Error("Returning from Diplomacy reallocated valley buffers");
    if (!rows[0].frames || rows[1].frames || !rows[2].frames)
      throw Error(
        "Valley should stop drawing in Diplomacy and resume on return",
      );
  } else if (town) {
    for (const [stage, ready] of [
      ["intact", 0],
      ["ruins", 5],
      ["framing", 4],
      ["restored", 3],
    ]) {
      if (ready) {
        await page.evaluate(async (day) => {
          const { readKingdoms, writeKingdoms } =
            await import("/src/storage.ts");
          const book = await readKingdoms();
          book.games[0].map[15].repairsUntil = day;
          await writeKingdoms(book);
        }, ready);
        await page.reload();
        await page
          .getByRole("button", { name: /^Continue ·/ })
          .first()
          .click();
        await click("Explore in 3D");
      }
      await canvas.waitFor();
      await page
        .locator('[data-valley-pin="15"][data-estate="' + stage + '"]')
        .waitFor({ state: "attached" });
      await click("Travel guide");
      await page.getByRole("button", { name: /^Estates/ }).click();
      await page.locator('[data-place-id="15"]').click();
      rows.push(await sample(stage));
    }
  } else {
    rows.push(await sample("River"));
    await page.getByRole("button", { name: /Prepare company/ }).click();
    rows.push(await sample("Preparing company"));
    await page.keyboard.press("Escape");
    await canvas.press("-");
    await canvas.press("-");
    rows.push(await sample("Overview"));
    await page.getByTitle("Pause map effects").click();
    rows.push(await sample("Paused"));
    await page.getByTitle("Play map effects").click();
    rows.push(await sample("Resumed"));
  }
  if (rows.length) console.table(rows);
  if (errors.length) throw Error(errors.join("\n"));
} finally {
  await browser.close();
}
