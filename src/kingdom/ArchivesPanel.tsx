import { summaryOf } from "./SecondReign";
import { sizeLabel } from "./epic";
import { useState, useRef } from "react";
import { Download, Upload, X } from "lucide-react";
import {
  snapshot,
  encodeBookmark,
  readBookmark,
  type Bookmark,
} from "./archives";
import type { World, Chronicle } from "./world";
export function ArchivesPanel({
  w,
  book,
  save,
  open,
  close,
}: {
  w?: World;
  book: Chronicle;
  save: (entry: Bookmark) => void;
  open: (w: World) => void;
  close: () => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [label, set] = useState(""),
    [status, note] = useState(""),
    [busy, setBusy] = useState(false);
  const add = (entry: Bookmark) => {
    save(entry);
    set("");
    note(entry.name + " · Day " + entry.world.day + " saved.");
  };
  async function download(entry: Bookmark) {
    try {
      const text = await encodeBookmark(entry);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([text], { type: "application/json" }),
      );
      a.download =
        "Kingdoms-" +
        (entry.world.chapter + 1) +
        "-day-" +
        entry.world.day +
        ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch {
      note("Could not export this snapshot.");
    }
  }
  return (
    <div className="veil">
      <section
        className="panel royalIntro archiveShelf"
        role="dialog"
        aria-label="Campaign archives"
      >
        <button className="royalClose" aria-label="Close" onClick={close}>
          <X />
        </button>
        <h2>Archives</h2>
        <p>
          Bookmark a turning point. Opening a copy saves your current run here
          first.
        </p>
        {w && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              add(snapshot(w, label));
            }}
          >
            <input
              aria-label="Bookmark name"
              placeholder="Name this turn"
              value={label}
              maxLength={40}
              onChange={(e) => set(e.target.value)}
            />
            <button className="secondary">Bookmark turn</button>
          </form>
        )}
        <input
          ref={file}
          type="file"
          aria-label="Import snapshot"
          hidden
          accept=".json"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setBusy(true);
            try {
              if (f.size > 5000000) throw Error();
              add(await readBookmark(await f.text()));
            } catch {
              note("Import failed. Choose an intact Kingdoms v2 snapshot.");
            } finally {
              setBusy(false);
            }
          }}
        />
        <button
          disabled={busy}
          className="link"
          onClick={() => file.current?.click()}
        >
          <Upload size={15} />
          Import a snapshot
        </button>
        {status && <p role="status">{status}</p>}
        {book.archives?.map((entry, i) => (
          <div className="archivedTurn" key={entry.time + "-" + i}>
            <button
              className="secondary"
              onClick={() => open(structuredClone(entry.world))}
            >
              {entry.name} · Day {entry.world.day}
              <small>
                {sizeLabel(entry.world)} ·{" "}
                {entry.world.reign ? summaryOf(entry.world.reign) + " · " : ""}
                {new Date(entry.time).toLocaleString()}
              </small>
            </button>
            <button
              className="link"
              aria-label={"Export snapshot " + (i + 1)}
              title="Export snapshot"
              onClick={() => download(entry)}
            >
              <Download size={18} />
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}
