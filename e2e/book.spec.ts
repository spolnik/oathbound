import { test, expect } from "@playwright/test";
for (const width of [1366, 390]) {
  test(
    "book chapters, page turns and index filters at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/");
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      await button("Gallery").click();
      await button("Chapter VI · Elemental Mages").click();
      const cards = page.locator(".archive .card");
      await expect(cards).toHaveCount(4);
      await expect(page.locator(".bioHeader")).toContainText("Veyr");
      await button("Previous character").click();
      await expect(page.locator(".bioHeader")).toContainText("Magma Titan");
      await page.keyboard.press("ArrowRight");
      await expect(page.locator(".bioHeader")).toContainText("Veyr");
      await page.getByLabel("Search gallery").fill("NIV");
      await expect(cards).toHaveCount(1);
      await expect(page.locator(".bioHeader")).toContainText("Nivara");
      await page.getByLabel("Search gallery").fill("unknown");
      await expect(page.getByText("No matching entries")).toBeVisible();
      await button("Show all characters").click();
      await expect(cards).toHaveCount(68);
      await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width);
    },
  );
  test(
    "knight view follows the roster and survives reload at " + width,
    async ({ page }, info) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/");
      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      await button("New game").click();
      await button("Knights").click();
      const canvas = page.locator(".fullKnight canvas");
      await expect(button("Portrait")).toHaveAttribute("aria-pressed", "true");
      await button("3D").click();
      await expect(canvas).toHaveAttribute("data-model", "blender");
      await page.locator(".rosterKnight").filter({ hasText: "Rowan" }).click();
      await expect(canvas).toHaveAttribute("aria-label", "Rotate Rowan");
      await expect(page.locator(".fullKnight.fitted")).toBeVisible();
      await canvas.press("ArrowRight");
      await page.screenshot({ path: info.outputPath("knight3D.png") });
      await button("Gear").click();
      await button("Portrait").click();
      await expect(canvas).toHaveCount(0);
      await expect(
        page.getByRole("img", { name: "Rowan in armor" }),
      ).toBeVisible();
      await page.screenshot({ path: info.outputPath("portrait.png") });
      await page.reload();
      await button("Continue").click();
      await button("Knights").click();
      await button("Gear").click();
      await expect(button("Portrait")).toHaveAttribute("aria-pressed", "true");
      await expect(canvas).toHaveCount(0);
    },
  );
  test("owned knight filters and sorting at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await button("New game").click();
    await button("Knights").click();
    await button("Filter knights").click();
    const panel = page.getByRole("dialog");
    await panel.getByLabel("Faction").selectOption({ label: "Elves" });
    await expect(button("No matches")).toBeDisabled();
    await button("Reset all").click();
    await panel.getByLabel("Class").selectOption({ label: "Ranger" });
    await panel.getByLabel("Sort by").selectOption({ label: "Name A–Z" });
    await button("Show 2 knights").click();
    const roster = page.locator(".rosterKnight");
    await expect(roster).toHaveCount(2);
    await expect(roster.first()).toContainText("Finn");
    await expect(page.locator(".identity")).toContainText("Finn");
    await button("Filter knights").click();
    await panel.getByLabel("Equipment").selectOption({ label: "No gear" });
    await panel.getByLabel("Search by name").fill("row");
    await button("Show 1 knight").click();
    await expect(page.locator(".identity")).toContainText("Rowan");
    await button("Clear knight filters").click();
    await expect(roster).toHaveCount(6);
  });
}

for (const mobile of [false, true]) {
  test.describe("3D gallery " + (mobile ? "touch" : "desktop"), () => {
    test.use({
      viewport: { width: mobile ? 390 : 1366, height: 844 },
      hasTouch: mobile,
      reducedMotion: mobile ? "reduce" : "no-preference",
    });
    for (const [chapter, names] of [
      [
        "II · Elves",
        [
          "Lethiel",
          "Oryn",
          "Nimue",
          "Talan",
          "Eirwen",
          "Faelar",
          "Sylra",
          "Ithil",
          "Vaelis",
          "Caladren",
          "Naeris",
          "Aelthorn",
          "King Aurelion",
        ],
      ],
      [
        "IV · Goblins & hobgoblins",
        [
          "Pik",
          "Rakka",
          "Mizzi",
          "Korr",
          "Nix",
          "Ghor",
          "Zetha",
          "Grib",
          "Veska",
          "Rhaz",
          "Bog Skulker",
          "Skrit",
          "Vorga",
          "King Mardok",
        ],
      ],
      ["V · Monsters", ["Ashwing", "Vesperwing"]],
      [
        "III · Dwarves",
        [
          "Borin",
          "Svala",
          "Durgan",
          "Helvi",
          "Runa",
          "Keld",
          "Magna",
          "Ormund",
          "Brynja",
          "Thorek",
          "Rune Warden",
          "Haldra",
          "Vorn",
          "King Durgrim",
        ],
      ],
    ] as const)
      test(
        "keeps stance and switches rigs in " + chapter,
        async ({ page }, info) => {
          test.setTimeout(80000);
          const errors: string[] = [];
          page.on("pageerror", (e) => errors.push(e.message));
          const button = (name: string) =>
            page.getByRole("button", { name, exact: true }).first();
          await page.goto("/");
          await button("Gallery").click();
          await button("Chapter " + chapter).click();
          for (const name of names) {
            await page.getByLabel("Search gallery").fill(name);
            await expect(page.locator(".bioHeader")).toContainText(name);
            if (name === names[0]) {
              await button("3D model").click();
              await button("Battle stance").click();
            }
            const model = page.locator(".showcase canvas");
            await expect(model).toHaveAttribute(
              "aria-label",
              new RegExp("^" + name + " in 3D"),
            );
            await expect(model).toHaveAttribute("data-model", "blender");
            await expect(model).toHaveAttribute("data-stance", "true");
            await model.press("ArrowRight");
            await model.screenshot({ path: info.outputPath(name + ".jpg") });
            if (name === "Ashwing" || name === "Vesperwing") {
              await button("Skills").click();
              const skill =
                name === "Ashwing" ? "Scorching gale" : "Acid spray";
              await button("Preview " + skill).click();
              await expect(model).toHaveAttribute("data-skill", skill);
              await expect(model).toHaveAttribute("data-performing", "true");
              await page.waitForTimeout(760);
              await model.screenshot({
                path: info.outputPath(name + "-flight.jpg"),
              });
              await expect(model).not.toHaveAttribute(
                "data-performing",
                "true",
              );
            }
            await expect(page.locator("body")).toHaveJSProperty(
              "scrollWidth",
              mobile ? 390 : 1366,
            );
          }
          expect(errors).toEqual([]);
        },
      );
  });
}
