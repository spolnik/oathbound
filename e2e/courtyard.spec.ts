import { test, expect } from "@playwright/test";

test("the Fire Mage leaves one scorch per knight and the preview can rewind the impact", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.goto("/scripts/courtyard.html?mage");
  await expect(page.locator("#veil")).toHaveCount(0, { timeout: 15000 });
  const canvas = page.locator("canvas");
  const time = page.getByRole("slider");
  const attack = page.getByRole("combobox");
  await attack.selectOption({ label: "3 · Veyr · Pyre of dawn" });
  await time.fill("450");
  await expect(canvas).not.toHaveAttribute("data-scorches");
  await page.getByText("Impact", { exact: true }).click();
  await expect(canvas).toHaveAttribute("data-scorches", "4");
  await time.fill("605");
  const first = await canvas.screenshot({
    path: info.outputPath("contact.png"),
  });
  await time.fill("950");
  await expect(canvas).toHaveAttribute("data-scorches", "4");
  expect(first.equals(await canvas.screenshot())).toBe(false);
  await time.fill("450");
  await expect(canvas).not.toHaveAttribute("data-scorches");
  await page.getByRole("button", { name: "Diagonal" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await time.fill("605");
  await expect(canvas).toHaveAttribute("data-scorches", "4");
  await canvas.screenshot({ path: info.outputPath("mobile.png") });
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
  expect(errors).toEqual([]);
});

for (const reduced of [false, true]) {
  test(
    "Tower targeting and pause with " +
      (reduced ? "reduced" : "full") +
      " motion",
    async ({ page }) => {
      await page.emulateMedia({
        reducedMotion: reduced ? "reduce" : "no-preference",
      });
      await page.addInitScript(() =>
        localStorage.setItem("oathbound.autoBattle", "off"),
      );
      await page.goto("/");
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      await button("New game").click();
      await button("Tower").click();
      await button("Begin battle").click();
      const field = page.locator(".arena canvas");
      await expect(page.locator(".orders")).toBeVisible({ timeout: 15000 });
      // A canvas screenshot also includes the HUD. Edge composites the
      // new range badges once after the first frame, even with no WebGL draws.
      async function settledFrame() {
        let frame = await field.screenshot();
        await expect
          .poll(
            async () => {
              const image = await field.screenshot();
              const settled = frame.equals(image);
              frame = image;
              return settled;
            },
            { timeout: 2500 },
          )
          .toBe(true);
        return frame;
      }
      const first = reduced ? await settledFrame() : await field.screenshot();
      await page.waitForTimeout(360);
      expect(first.equals(await field.screenshot())).toBe(reduced);
      await expect(button("Pause")).toBeDisabled();
      await page
        .locator(".arena")
        .getByRole("switch", { name: "Auto battle" })
        .click();
      await button("Pause").click();
      await expect(button("Play")).toBeVisible();
      // Allow the switch from the manual layout to settle in the compositor.
      // Then require an identical frame through a second pause interval.
      const paused = await settledFrame();
      await page.waitForTimeout(290);
      expect(paused.equals(await field.screenshot())).toBe(true);
    },
  );
}

test("both dragon coats can fly, switch cameras and land in the rehearsal", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  for (const coat of ["dragon", "obsidian"]) {
    await page.goto("/scripts/courtyard.html?" + coat);
    await expect(page.locator("#veil")).toHaveCount(0, { timeout: 15000 });
    const canvas = page.locator("canvas");
    const time = page.getByRole("slider");
    await expect(canvas).toHaveAttribute("data-arena", "cavern");
    await expect(page.locator("#step option:checked")).toContainText(
      "Scorching gale",
    );
    await time.fill("350");
    await expect(canvas).toHaveAttribute("data-flight", "true");
    const action = await canvas.screenshot({
      path: info.outputPath(coat + "-action.png"),
    });
    await page.getByRole("button", { name: "Action" }).click();
    expect((await canvas.screenshot()).equals(action)).toBe(false);
    await page.getByRole("button", { name: "Diagonal" }).click();
    await time.fill("605");
    await expect(canvas).toHaveAttribute(
      "data-breath",
      coat === "obsidian" ? "obsidian" : "ashwing",
    );
    await canvas.screenshot({ path: info.outputPath(coat + "-static.png") });
    await time.fill("1000");
    await expect(canvas).not.toHaveAttribute("data-flight");
    await expect(canvas).not.toHaveAttribute("data-breath");
  }
  expect(errors).toEqual([]);
});

for (const [preset, width, reduced] of [
  ["Performance", 390, false],
  ["Cinematic", 1366, false],
  ["Balanced", 1366, true],
] as const) {
  test(
    "Vault breath follows the hit, flyover and reset · " + preset,
    async ({ page }, info) => {
      test.setTimeout(55000);
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });
      await page.setViewportSize({ width, height: width === 390 ? 844 : 840 });
      await page.addInitScript(
        (p) => localStorage.setItem("oathbound.graphics", p),
        preset,
      );
      if (reduced) await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/scripts/courtyard.html?vault");
      await expect(page.locator("#veil")).toHaveCount(0, { timeout: 20000 });
      const canvas = page.locator("canvas");
      const time = page.getByRole("slider");
      await expect(canvas).toHaveAttribute("data-graphics", preset);
      const breath = async () => {
        if (reduced) await expect(canvas).not.toHaveAttribute("data-breath");
        else await expect(canvas).toHaveAttribute("data-breath", "ashwing");
      };
      await breath();
      await expect(canvas).not.toHaveAttribute("data-flight");
      await time.fill("0");
      await expect(canvas).not.toHaveAttribute("data-breath");
      const option = page
        .locator("#step option")
        .filter({ hasText: "45 tiles" })
        .first();
      await page
        .locator("#step")
        .selectOption((await option.getAttribute("value")) as string);
      await time.fill("670");
      await expect(canvas).toHaveAttribute("data-hazard", "Vault inferno");
      if (reduced) await expect(canvas).not.toHaveAttribute("data-flight");
      else await expect(canvas).toHaveAttribute("data-flight", "true");
      await breath();
      await canvas.screenshot({ path: info.outputPath("inferno.png") });
      await time.fill("1000");
      for (const key of ["flight", "breath", "hazard"])
        await expect(canvas).not.toHaveAttribute("data-" + key);
      expect(errors).toEqual([]);
    },
  );
}

for (const [mode, title, cast] of [
  [
    "rangers",
    "the four company archers draw, shoot and rewind on the same board",
    [
      [4, "Finn"],
      [9, "Isolde"],
      [17, "Flamus"],
      [1, "Rowan"],
    ],
  ],
  [
    "elves",
    "the four elven bows fire on both sides and rewind to full draw",
    [
      [19, "Lethiel"],
      [24, "Faelar"],
      [27, "Vaelis"],
      [50, "Aelthorn"],
    ],
  ],
  [
    "court=elm",
    "the elm guard rehearse sword, axe and spell against the king",
    [
      [20, "Oryn"],
      [22, "Talan"],
      [21, "Nimue"],
      [23, "Eirwen"],
      [51, "King Aurelion"],
      [49, "Naeris"],
    ],
  ],
  [
    "court=sun",
    "the sun court rehearse each weapon and rewind to contact",
    [
      [28, "Caladren"],
      [25, "Sylra"],
      [26, "Ithil"],
    ],
  ],
  [
    "court=forge",
    "the first furnace rehearses both guards and the king of Karth",
    [
      [29, "Borin"],
      [31, "Durgan"],
      [32, "Helvi"],
      [30, "Svala"],
      [52, "Rune Warden"],
      [55, "King Durgrim"],
      [53, "Haldra"],
      [54, "Vorn"],
    ],
  ],
  [
    "court=gate",
    "the ice door rehearses the second dwarf company",
    [
      [35, "Magna"],
      [33, "Runa"],
      [36, "Ormund"],
      [34, "Keld"],
    ],
  ],
  [
    "court=crown",
    "the garnet crown rehearses the champions of Karth",
    [
      [37, "Brynja"],
      [38, "Thorek"],
    ],
  ],
  [
    "court=marsh",
    "the reed marsh rehearses the marsh scouts and all four Cinderclan defenders",
    [
      [42, "Korr"],
      [40, "Rakka"],
      [41, "Mizzi"],
      [39, "Pik"],
      [59, "King Mardok"],
      [58, "Vorga"],
      [57, "Skrit"],
      [56, "Bog Skulker"],
    ],
  ],
  [
    "court=ferry",
    "the last ferry rehearses Ghor’s diagonal grip and Nix’s draw",
    [
      [45, "Zetha"],
      [44, "Ghor"],
      [46, "Grib"],
      [43, "Nix"],
    ],
  ],
  ["land=ice", "Ice Queen casts in her hall", [[65, "Ice Queen"]]],
  ["land=crypt", "Lich Emperor casts in his crypt", [[66, "Lich Emperor"]]],
  ["land=forge", "Magma Titan strikes in the forge", [[67, "Magma Titan"]]],
  ["mage=Veyr", "Veyr casts between two wyverns", [[60, "Veyr"]]],
  ["mage=Nivara", "Nivara casts between two wyverns", [[61, "Nivara"]]],
  ["mage=Orren", "Orren casts between two wyverns", [[62, "Orren"]]],
  ["mage=Zephyra", "Zephyra casts between two wyverns", [[63, "Zephyra"]]],
  [
    "court=basalt",
    "the basalt throne rehearses Rhaz and Veska at contact",
    [
      [48, "Rhaz"],
      [47, "Veska"],
    ],
  ],
  [
    "company",
    "the original company strikes, casts and rewinds on both sides",
    [
      [5, "Osric"],
      [6, "Imani"],
      [7, "Corvin"],
      [11, "Seraph"],
      [8, "Darius"],
      [18, "Malrec"],
    ],
  ],
] as const)
  test(title, async ({ page }, info) => {
    test.setTimeout(80000);
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    const models = new Set<string>();
    page.on("response", (response) => {
      const url = new URL(response.url());
      if (response.ok() && url.pathname.startsWith("/knights/"))
        models.add(url.pathname.split("/").pop()!);
    });
    await page.goto("/scripts/courtyard.html?" + mode);
    await expect(page.locator("#veil")).toHaveCount(0, { timeout: 35000 });
    const canvas = page.locator("canvas");
    for (const [id, name] of cast) {
      expect(models.has(id + ".glb")).toBe(true);
      expect(
        ["png", "ktx2"].some((ext) =>
          models.has("Brocade" + name.replaceAll(" ", "") + "." + ext),
        ),
      ).toBe(true);
      const option = page
        .locator("#step option")
        .filter({ hasText: " · " + name + " · " })
        .first();
      await page
        .locator("#step")
        .selectOption((await option.getAttribute("value"))!);
      // Read immediately after each seek. The scene's embers can still vary
      // slightly. tests/models.test.ts checks the actual pose and string.
      const result = await canvas.evaluate((node) => {
        const c = node as HTMLCanvasElement,
          gl = c.getContext("webgl2")!,
          slider =
            document.querySelector<HTMLInputElement>("input[type=range]")!;
        function read(value: number) {
          slider.value = String(value);
          slider.dispatchEvent(new Event("input"));
          const data = new Uint32Array(c.width * c.height);
          gl.readPixels(
            0,
            0,
            c.width,
            c.height,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            new Uint8Array(data.buffer),
          );
          return data;
        }
        function changes(a: Uint32Array, b: Uint32Array) {
          let changed = 0;
          for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) changed++;
          return changed / a.length;
        }
        const release = read(230),
          impact = read(530),
          rewind = read(230);
        return {
          motion: changes(release, impact),
          rewind: changes(release, rewind),
        };
      });
      expect(result.motion, name).toBeGreaterThan(0.01);
      expect(result.rewind, name).toBeLessThan(0.001);
      await canvas.screenshot({ path: info.outputPath(name + ".png") });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator("#speed").click();
    await page.locator("#speed").click();
    await expect(page.locator("#speed")).toHaveText("4×");
    const current = await page.locator("#step").inputValue();
    await page.locator("#play").click();
    await expect(page.locator("#step")).not.toHaveValue(current);
    await page.locator("#play").click();
    expect(errors).toEqual([]);
  });
