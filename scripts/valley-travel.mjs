// Run from profile-valley.mjs with --epic --travel. Only count resources
// allocated by this map. A canvas can be detached before cleanup fires.
export function trackValley() {
  const proto = WebGL2RenderingContext.prototype;
  const stats = (window.travelStats = {
    objects: {},
    ready: [],
    waits: 0,
    closed: 0,
  });
  const tracked = new WeakMap();
  function observe(canvas) {
    let counts = tracked.get(canvas);
    if (!counts) {
      counts = {};
      tracked.set(canvas, counts);
      canvas.addEventListener(
        "webglcontextlost",
        () => {
          stats.closed++;
          for (const [kind, n] of Object.entries(counts))
            stats.objects[kind] -= n;
          tracked.delete(canvas);
        },
        { once: true },
      );
    }
    return counts;
  }
  for (const kind of [
    "Program",
    "Buffer",
    "Texture",
    "VertexArray",
    "Framebuffer",
    "Renderbuffer",
  ]) {
    const live = new WeakSet();
    const create = proto["create" + kind],
      remove = proto["delete" + kind];
    stats.objects[kind] = 0;
    proto["create" + kind] = function (...args) {
      const o = create.apply(this, args);
      if (o && this.canvas.closest?.(".valleyWindow")) {
        const counts = observe(this.canvas);
        counts[kind] = (counts[kind] ?? 0) + 1;
        live.add(o);
        stats.objects[kind]++;
      }
      return o;
    };
    proto["delete" + kind] = function (o) {
      const counts = tracked.get(this.canvas);
      if (counts && live.delete(o)) {
        counts[kind]--;
        stats.objects[kind]--;
      }
      return remove.call(this, o);
    };
  }
  const original = proto.getProgramInfoLog;
  proto.getProgramInfoLog = function (...args) {
    if (!this.canvas.closest?.(".valleyWindow"))
      return original.apply(this, args);
    const start = performance.now(),
      status = original.apply(this, args);
    stats.waits += performance.now() - start;
    return status;
  };
  let start, waits;
  document.addEventListener(
    "click",
    (e) => {
      if (
        e.target.closest?.("button")?.getAttribute("aria-label") !==
          "Explore in 3D" &&
        !e.target.closest?.("button")?.textContent.includes("Explore in 3D")
      )
        return;
      start = performance.now();
      waits = stats.waits;
    },
    true,
  );
  new MutationObserver((changes) => {
    if (
      start === undefined ||
      !changes.some((c) => c.target.dataset.valley === "ready")
    )
      return;
    stats.ready.push({
      entryMs: Math.round(performance.now() - start),
      logMs: Math.round(stats.waits - waits),
    });
    start = undefined;
  }).observe(document, {
    subtree: true,
    attributes: true,
    attributeFilter: ["data-valley"],
  });
}

export async function travel(page, canvas, click, cycles) {
  if (!Number.isInteger(cycles) || cycles < 1)
    throw Error("TOURS must be a positive integer");
  const session = await page.context().newCDPSession(page);
  const rows = [];
  const point = async (id) => {
    await click("Travel guide");
    await page.getByRole("button", { name: /^All sites/ }).click();
    // The map stops drawing underneath the guide. Time each flight from
    // the destination click and exclude the intervening dialog entirely.
    await page.evaluate(() => {
      document.addEventListener(
        "click",
        () => {
          window.travelStats.departed = performance.now();
          window.valleyProfile.frames = [];
        },
        { capture: true, once: true },
      );
    });
    await page.locator('.travelGuide [data-place-id="' + id + '"]').click();
    await page.waitForTimeout(1800);
    return page.evaluate(() =>
      window.valleyProfile.frames
        .filter((f) => f.start >= window.travelStats.departed)
        .map((f) => ({ ...f, elapsed: f.end - window.travelStats.departed })),
    );
  };
  for (let i = 0; i < cycles; i++) {
    if (i) {
      await click("Explore in 3D");
      await canvas.waitFor({ timeout: 30000 });
    }
    await page.waitForTimeout(1200);
    const flights = [await point(26), await point(18)];
    const row = await page.evaluate((flights) => {
      const stats = window.travelStats,
        frames = flights.flat();
      if (flights.some((f) => f.length < 2))
        throw Error("Missing travel frames");
      const intervals = flights
        .flatMap((flight) =>
          flight.slice(1).map((f, i) => f.end - flight[i].end),
        )
        .sort((a, b) => a - b);
      return {
        ...stats.ready.at(-1),
        firstMs: Math.round(Math.max(...flights.map((f) => f[0].elapsed))),
        frames: frames.length,
        draws: frames.at(-1)?.draws,
        triangles: frames.at(-1)?.triangles,
        p95: Math.round(intervals[Math.ceil(intervals.length * 0.95) - 1]),
        peak: Math.round(intervals.at(-1)),
        buffers: stats.objects.Buffer,
      };
    }, flights);
    if (!row.frames || !row.entryMs)
      throw Error("No valley frame or entry measurement");
    await click("Painted map");
    await canvas.waitFor({ state: "detached" });
    await page.locator(".country[data-terrain=ready]").waitFor();
    await page.waitForTimeout(550);
    await session.send("HeapProfiler.collectGarbage");
    const heap = await session.send("Runtime.getHeapUsage");
    const dom = await session.send("Memory.getDOMCounters");
    const outstanding = await page.evaluate(() => ({
      closed: window.travelStats.closed,
      ...window.travelStats.objects,
    }));
    rows.push({
      tour: i + 1,
      ...row,
      heapMiB: +(heap.usedSize / 1048576).toFixed(1),
      nodes: dom.nodes,
      listeners: dom.jsEventListeners,
      ...outstanding,
    });
  }
  console.table(rows);
  if (
    rows.some(
      (row) =>
        row.buffers <= 0 ||
        row.closed !== row.tour ||
        row.Program ||
        row.Buffer ||
        row.Texture ||
        row.VertexArray ||
        row.Framebuffer ||
        row.Renderbuffer,
    )
  )
    throw Error("A tour left an open context or unaccounted resources");
  await session.detach();
}
