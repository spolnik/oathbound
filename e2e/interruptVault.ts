import type { Page } from "@playwright/test";

export async function simulateVaultLoss(page: Page) {
  await page.addInitScript(() => {
    const proto = (window as Window & { GPUDevice?: { prototype: object } })
      .GPUDevice?.prototype;
    if (!proto) return;
    const lost = Object.getOwnPropertyDescriptor(proto, "lost")?.get;
    if (!lost) return;
    Object.defineProperty(proto, "lost", {
      configurable: true,
      get() {
        return Promise.race([
          lost.call(this),
          new Promise((resolve) =>
            window.addEventListener(
              "interrupt-vault",
              () =>
                resolve({
                  reason: "unknown",
                  message: "Interrupted during a turn",
                }),
              { once: true },
            ),
          ),
        ]);
      },
    });
  });
}
