import { X, MapPin } from "lucide-react";
import type { World } from "./world";
import "./dispatches.css";
type Edit = (fn: (w: World) => void) => void;
export function Courier({
  w,
  open,
  edit,
}: {
  w: World;
  open: () => void;
  edit: Edit;
}) {
  const paper = w.dispatches?.[0];
  if (!paper || paper.read) return null;
  function dismiss() {
    edit((next) => {
      next.dispatches![0].read = true;
    });
  }
  return (
    <div className="courierPost">
      <button
        onClick={() => {
          dismiss();
          open();
        }}
      >
        <small>New dispatch · Day {paper.day}</small>
        <strong>{paper.title}</strong>
      </button>
      <button aria-label="Dismiss dispatch" onClick={dismiss}>
        <X size={15} />
      </button>
    </div>
  );
}
export function Dispatches({
  w,
  locate,
}: {
  w: World;
  locate: (i: number) => void;
}) {
  if (!w.dispatches?.length) return null;
  return (
    <section className="warLetters" aria-label="Weekly dispatches">
      {w.dispatches.map((paper, i) => {
        const prior = w.dispatches![i + 1];
        const entry = (
          <article
            style={{
              backgroundImage:
                "linear-gradient(90deg,#090e19fa,#090e19dd 56%,#090e1930),url(/" +
                paper.art +
                ".webp)",
            }}
          >
            <small>
              Day {paper.day} · {paper.season}
            </small>
            <h2>{paper.title}</h2>
            <p>{paper.report}</p>
            <div>
              {paper.estates} estates ·{" "}
              {prior || paper.day === 8
                ? paper.victories -
                  (prior?.victories ?? 0) +
                  " victories last week"
                : paper.victories + " victories"}
            </div>
            {paper.target !== undefined && (
              <button className="link" onClick={() => locate(paper.target!)}>
                <MapPin size={14} />
                {w.map[paper.target].name}
              </button>
            )}
          </article>
        );
        return i ? (
          <details key={paper.day}>
            <summary>
              Day {paper.day} · {paper.title}
            </summary>
            {entry}
          </details>
        ) : (
          <div key={paper.day}>{entry}</div>
        );
      })}
    </section>
  );
}
