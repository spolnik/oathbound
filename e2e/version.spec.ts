import { test, expect, type Page } from "@playwright/test";
import { playOut } from "./battle";

async function versions(page: Page) {
  let installed = "first",
    published = "first",
    checks = 0;
  // Development has no deployment marker. Supply the two production inputs.
  await page.route("/", async (route) => {
    const response = await route.fetch();
    const html = (await response.text()).replace(
      "<head>",
      '<head><meta name="oathbound-version" content="' + installed + '">',
    );
    await route.fulfill({ response, body: html });
  });
  await page.route("**/version.json", async (route) => {
    checks++;
    if (published === "offline") return route.abort();
    await route.fulfill({ json: { version: published } });
  });
  await page.goto("/");
  await expect.poll(() => checks).toBe(1);
  return {
    notice: page.getByText("New version available"),
    checks: () => checks,
    publish: (next: string) => {
      published = next;
    },
    upgrade: () => {
      installed = published;
    },
    signal: (name = "focus") =>
      page.evaluate((event) => {
        window.dispatchEvent(new Event(event));
      }, name),
  };
}

test("a new release waits through combat and results, then refresh preserves the reward", async ({
  page,
}, info) => {
  test.setTimeout(60_000);
  const v = await versions(page);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("New game").click();
  await expect.poll(v.checks).toBe(2);
  await expect(v.notice).toHaveCount(0);
  await button("Begin battle").click();
  await expect(page.locator(".arena")).toBeVisible();
  v.publish("second");
  await v.signal();
  await v.signal("vite:preloadError");
  await expect(v.notice).toHaveCount(0);
  await playOut(page);
  await v.signal();
  await expect(v.notice).toHaveCount(0);
  expect(v.checks()).toBe(2);
  await button("Close battle results").click();
  await expect(v.notice).toBeVisible();
  await page.screenshot({ path: info.outputPath("update.png") });
  v.upgrade();
  await button("Refresh").click();
  await button("Continue").click();
  await expect(page.getByText("Watch Hill")).toBeVisible();
  await expect(v.notice).toHaveCount(0);
});

test("mobile update can be deferred and disappears as soon as combat starts", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const v = await versions(page);
  v.publish("offline");
  await v.signal();
  await expect.poll(v.checks).toBe(2);
  await expect(v.notice).toHaveCount(0);
  v.publish("second");
  await v.signal("online");
  await expect(v.notice).toBeVisible();
  await page.screenshot({ path: info.outputPath("mobile.png") });
  await page.getByRole("button", { name: "Later" }).click();
  await page.getByRole("button", { name: "New game" }).click();
  await expect.poll(v.checks).toBe(4);
  await expect(v.notice).toHaveCount(0);
  v.publish("third");
  await v.signal("vite:preloadError");
  await expect(v.notice).toBeVisible();
  await page.screenshot({ path: info.outputPath("campaign.png") });
  await page
    .getByRole("button", { name: "Begin battle" })
    .click({ timeout: 4000 });
  await expect(page.locator(".arena")).toBeVisible();
  await expect(v.notice).toHaveCount(0);
});

test("periodic checks notice releases and Later snoozes the same build for ten minutes", async ({
  page,
}) => {
  await page.clock.install();
  const v = await versions(page);
  v.publish("second");
  await page.clock.fastForward(61_000);
  await expect(v.notice).toBeVisible();
  await page.getByRole("button", { name: "Later" }).click();
  await page.clock.fastForward(9 * 60_000);
  await expect.poll(v.checks).toBeGreaterThanOrEqual(3);
  await expect(v.notice).toHaveCount(0);
  await page.clock.fastForward(61_000);
  await expect(v.notice).toBeVisible();
});
