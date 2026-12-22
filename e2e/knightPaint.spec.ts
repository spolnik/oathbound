import { test, expect } from "@playwright/test";
type Trace = { uploaded: number[]; supported?: boolean };
type ProbeWindow = Window & { paintTrace?: Trace };

// These tests intercept the primary response itself. check-art-cache.mjs
// separately exercises integrity checks, caching and retries in the worker.
test.use({ serviceWorkers: "block" });
for (const mode of ["WebGPU", "WebGL 2", "unsupported", "damaged"])
  test("Rowan battle textures · " + mode, async ({ page }) => {
    test.setTimeout(80000);
    const errors: string[] = [],
      files: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (
        /validation error|INVALID_|incomplete texture|texture format .*not supported/i.test(
          m.text(),
        )
      )
        errors.push(m.text());
    });
    page.on("request", (r) => {
      const name = new URL(r.url()).pathname.split("/").at(-1)!;
      if (/^(Brocade|Complexion)Rowan\./.test(name)) files.push(name);
    });
    if (mode === "damaged")
      await page.route("**/ComplexionRowan.ktx2", (r) =>
        r.fulfill({ body: "incomplete" }),
      );
    await page.addInitScript((mode) => {
      const gl = WebGL2RenderingContext.prototype;
      const ext = gl.getExtension;
      const record: Trace = { uploaded: [] };
      (window as ProbeWindow).paintTrace = record;
      gl.getExtension = function (this: WebGL2RenderingContext, name: string) {
        if (mode === "unsupported" && /bptc/i.test(name)) return null;
        const result = Reflect.apply(ext, this, [name]);
        if (/bptc/i.test(name)) record.supported = !!result;
        return result;
      } as typeof gl.getExtension;
      const upload = gl.compressedTexSubImage2D;
      gl.compressedTexSubImage2D = function (
        this: WebGL2RenderingContext,
        ...args: Parameters<typeof upload>
      ) {
        if (args[1] === 0) record.uploaded.push(args[4]);
        return Reflect.apply(upload, this, args);
      } as typeof upload;
      if (globalThis.GPUDevice) {
        const create = GPUDevice.prototype.createTexture;
        GPUDevice.prototype.createTexture = function (d) {
          record.supported = this.features.has("texture-compression-bc");
          if (d.format === "bc7-rgba-unorm-srgb")
            record.uploaded.push((d.size as GPUExtent3DDict).width);
          return create.call(this, d);
        };
      }
    }, mode);
    await page.goto("/#ashwing");
    await page
      .getByRole("checkbox", { name: /WebGPU lighting/ })
      .setChecked(mode === "WebGPU");
    await page.getByRole("button", { name: "Enter the vault" }).click();
    await expect(page.getByRole("button", { name: /Move to D3/ })).toBeVisible({
      timeout: 40000,
    });
    const { supported, uploaded } = await page.evaluate(() => {
      const { supported, uploaded } = (window as ProbeWindow).paintTrace!;
      return { supported, uploaded };
    });
    if (!supported || mode === "unsupported") {
      expect(files.sort()).toEqual(["BrocadeRowan.png", "ComplexionRowan.png"]);
      expect(uploaded).toEqual([]);
    } else {
      const fallback = mode === "damaged";
      expect(files.sort()).toEqual([
        "BrocadeRowan.ktx2",
        "ComplexionRowan.ktx2",
        ...(fallback ? ["ComplexionRowan.png"] : []),
      ]);
      expect(uploaded.sort((a, b) => a - b)).toEqual(
        fallback ? [512] : [512, 1024],
      );
    }
    expect(errors).toEqual([]);
  });
