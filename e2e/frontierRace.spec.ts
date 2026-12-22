import { test, expect } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { startWorld, emptyBook } from "../src/kingdom/world";
test("A third court can win the frontier and the loss names it", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const book = emptyBook(),
    w = startWorld(
      0,
      false,
      false,
      undefined,
      "Front0",
      8,
      true,
      "downs",
      true,
    );
  const p = w.sides[2],
    c = w.marches!,
    name = p.court!.name;
  p.wins = 12;
  w.seenScenes = [0];
  for (const at of c.sites.slice(0, 4)) w.map[at].owner = 2;
  c.leader = 2;
  c.dawns = 2;
  book.games[0] = w;
  await seedWorld(page, book);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await click("Kingdoms");
  await click("Resume · Day 1");
  await expect(page.locator(".marchPanel[data-alert] summary")).toContainText(
    name,
  );
  await page.screenshot({ path: ".cache/claimant.jpg" });
  await click("End turn");
  await expect(page.locator(".warEnd")).toContainText(name, { timeout: 13000 });
  await click("Skip story");
  await expect(page.locator(".warEnd h1")).toHaveText("Kingdom lost");
  expect(errors).toEqual([]);
});
