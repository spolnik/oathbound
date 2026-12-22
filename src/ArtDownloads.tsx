import { useEffect, useRef, useState } from "react";
import { Check, Download, Pause } from "lucide-react";
import { artRequest, type FileInfo } from "./artCache";

function message(error: unknown) {
  const reason = error instanceof Error ? error.message : "";
  if (reason === "storage")
    return "Browser storage is full or disabled. Free space to resume.";
  if (reason === "offline")
    return "Downloads unavailable. You can still stream the game.";
  return "Download interrupted. Resume to retry the missing files.";
}

export function ArtDownloads() {
  const [files, list] = useState<FileInfo[]>([]);
  const [running, run] = useState("");
  const [error, warn] = useState("");
  const stop = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    const refresh = () =>
      artRequest()
        .then((items) => {
          list(items);
          warn("");
        })
        .catch((e) => warn(message(e)));
    void refresh();
    navigator.serviceWorker.addEventListener("controllerchange", refresh);
    return () => {
      stop.current = true;
      mounted.current = false;
      navigator.serviceWorker.removeEventListener("controllerchange", refresh);
    };
  }, []);

  async function save(label: string, pack: FileInfo[]) {
    stop.current = false;
    run(label);
    warn("");
    const missing = pack.filter((file) => !file.stored);
    async function next() {
      while (!stop.current && missing.length) {
        const file = missing.shift()!;
        try {
          await artRequest(file.path);
          if (mounted.current)
            list((items) =>
              items.map((item) =>
                item.path === file.path ? { ...item, stored: true } : item,
              ),
            );
        } catch (e) {
          stop.current = true;
          if (mounted.current) warn(message(e));
        }
      }
    }
    await Promise.all([next(), next()]);
    if (mounted.current) run("");
  }
  return (
    <section className="artDownloads" aria-label="Local graphics">
      <strong>Keep graphics on this device</strong>
      <p>
        Art saves as you play. Download ahead for smoother play. Close to pause.
      </p>
      {["Artwork", "3D models"].map((label, index) => {
        const pack = files.filter(
          (item) =>
            (item.path.endsWith(".glb") ||
              item.path.startsWith("/knights/")) === !!index,
        );
        if (!pack.length) return null;
        const total = pack.reduce((n, file) => n + file.size, 0);
        const done = pack.reduce(
          (n, file) => n + (file.stored ? file.size : 0),
          0,
        );
        const active = label === running;
        return (
          <div key={label}>
            <label>
              {label}{" "}
              <small>
                {total === done
                  ? Math.ceil(total / 1e6)
                  : Math.floor(done / 1e6)}{" "}
                / {Math.ceil(total / 1e6)} MB
              </small>
              <progress aria-label={label} max={total} value={done} />
            </label>
            {total === done ? (
              <span>
                <Check size={16} /> Saved
              </span>
            ) : (
              <button
                className="secondary"
                disabled={!!running && !active}
                aria-label={(active ? "Pause " : "Download ") + label}
                onClick={() =>
                  active ? (stop.current = true) : void save(label, pack)
                }
              >
                {active ? <Pause size={15} /> : <Download size={15} />}
                {active ? "Pause" : "Download"}
              </button>
            )}
          </div>
        );
      })}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
