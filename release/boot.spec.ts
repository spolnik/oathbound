import { test, expect } from "@playwright/test";

const styles = "**/assets/index-*.css";
test("the crest paints before the first stylesheet arrives", async ({
  page,
}) => {
  let resume!: () => void;
  const gate = new Promise<void>((done) => {
    resume = done;
  });
  let requests = 0;
  await page.route(styles, async (route) => {
    requests++;
    await gate;
    await route.continue();
  });
  const requested = page.waitForRequest(styles);
  await page.goto("/", { waitUntil: "commit" });
  await requested;
  try {
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            performance.getEntriesByName("first-contentful-paint", "paint")
              .length,
        ),
      )
      .toBe(1);
    await expect(page.locator("#vigil")).toBeVisible();
    await expect(page.locator("#vigil img")).toHaveJSProperty("complete", true);
    await expect(page.getByRole("button", { name: "New game" })).toHaveCount(0);
    await page.screenshot({ path: test.info().outputPath("crest.png") });
  } finally {
    resume();
  }
  await expect(page.getByRole("button", { name: "New game" })).toBeVisible();
  expect(requests).toBe(1);
});

test("a missing stylesheet gives a working retry and preserves the adventure", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).click();
  await expect(page.getByText("Begin battle")).toBeVisible();
  await page.route(styles, (route) => route.abort());
  await page.reload();
  const retry = page.getByRole("link", { name: /Try again/ });
  await expect(retry).toBeVisible();
  await page.unroute(styles);
  await retry.click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByText("Begin battle")).toBeVisible();
});
