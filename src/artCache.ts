// The worker exists only in published builds. Local development keeps HMR
// and Playwright's network controls independent of installed artwork.
export const hosted = import.meta.env.PROD && "serviceWorker" in navigator;

export async function registerArt() {
  if (!hosted) return;
  await navigator.serviceWorker.register("/art-worker.js", {
    updateViaCache: "none",
  });
}

export type FileInfo = { path: string; size: number; stored: boolean };

export async function artRequest(path?: string) {
  const worker = navigator.serviceWorker.controller;
  if (!worker || new URL(worker.scriptURL).pathname !== "/art-worker.js")
    throw Error("offline");
  return new Promise<FileInfo[]>((resolve, reject) => {
    const { port1, port2 } = new MessageChannel();
    const timer = window.setTimeout(
      () => {
        port1.close();
        reject(Error("network"));
      },
      path ? 300_000 : 10000,
    );
    port1.onmessage = ({ data }) => {
      clearTimeout(timer);
      port1.close();
      if (data.error) reject(Error(data.error));
      else resolve(data.items ?? []);
    };
    worker.postMessage({ type: path ? "save" : "inventory", path }, [port2]);
  });
}
