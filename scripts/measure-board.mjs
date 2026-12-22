// Instrument isolated Edge profiles only. In matched runs, substitute the
// game's map RNG at the two practice battle entry points served by Vite.
// Leave the renderer, audio randomness and campaign RNG untouched.
export async function measureBoard(page) {
  const seed = process.argv.find((s) => s.startsWith("--seed="))?.slice(7);
  if (seed !== undefined) {
    if (!/^\d{1,9}$/.test(seed))
      throw Error("Pass a nonnegative integer for --seed");
    await page.route("**/src/VaultTrial.tsx*", async (route) => {
      const response = await route.fetch();
      const src = await response.text();
      if (
        !src.includes("fieldTrial(Math.random, mounted)") ||
        !src.includes("vaultTrial()")
      )
        throw Error("Check Vite trial entry points");
      const body =
        'import {randomFor as rehearsalSeed} from "/src/kingdom/land.ts";\n' +
        src
          .replace(
            "fieldTrial(Math.random, mounted)",
            `fieldTrial(rehearsalSeed(${Number(seed)}), mounted)`,
          )
          .replace(
            "vaultTrial()",
            `vaultTrial(rehearsalSeed(${Number(seed)}))`,
          );
      await route.fulfill({ response, body });
    });
  }
  await page.addInitScript(() => {
    const metrics = (window.boardMetrics = { repaints: 0, programs: 0 });
    const proto = CanvasRenderingContext2D.prototype,
      clear = proto.clearRect;
    proto.clearRect = function (x, y, w, h) {
      if (
        w === 1536 &&
        h === 768 &&
        this.canvas.width === w &&
        this.canvas.height === h &&
        metrics.active
      )
        metrics.repaints++;
      return clear.apply(this, arguments);
    };
    const gl = WebGL2RenderingContext.prototype,
      link = gl.linkProgram;
    gl.linkProgram = function (program) {
      if (metrics.active && this.canvas === window.riderField)
        metrics.programs++;
      return link.call(this, program);
    };
  });
}
