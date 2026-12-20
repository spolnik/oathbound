import { expect, type Page } from "@playwright/test";

// Run the actual battle clock in the lightweight view in economy tests.
// The dedicated battlefield test plays through at 4× with WebGL enabled.
export async function playOut(page: Page, timeout = 45000) {
  const arena = page.locator(".arena");
  await expect(arena.getByText("Skip")).toHaveCount(0);
  const cards = arena.getByText("Portraits", { exact: true });
  if (await cards.isVisible()) await cards.click();
  const speed = arena.getByTitle("Battle speed");
  for (let n = 0; n < 2 && (await speed.innerText()) !== "4×"; n++)
    await speed.click();
  const play = arena.getByLabel("Play", { exact: true });
  if (await play.isVisible()) await play.click();
  await expect(page.locator(".result")).toBeVisible({ timeout });
}
