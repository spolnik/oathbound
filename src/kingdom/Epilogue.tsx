import { useRef, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, X } from "lucide-react";
import {
  episodes,
  stories,
  regionName,
  localService,
  type Story,
} from "./valleys";
import { letters, knownLetters } from "./letters";
import { letterArt } from "./LetterPage";
import type { World } from "./world";
import "./valleyBook.css";
import "./epilogue.css";

export function scene(e: Story) {
  const i = episodes.indexOf(e);
  return {
    backgroundPosition:
      (i % 2 ? "100%" : "0") + " " + (Math.floor(i / 2) * 100) / 3 + "%",
  };
}

function leaves(w: World) {
  const accounts = stories(w).flatMap((e) => {
    const a = w.regions?.[e.key];
    if (!a?.close || a.second === undefined) return [];
    return [
      {
        key: e.key,
        region: regionName(w, e),
        title: e.title,
        voice: e.voice,
        art: scene(e),
        day: a.answered ?? a.opened,
        intro: e.opening,
        path:
          a.second === "lost" ? "Missed the rendezvous" : e.second[a.second][0],
        result: a.second === "lost" ? e.late : e.ending[a.second],
        after:
          a.award ??
          e.service[0] +
            (localService(w, e.key)
              ? " survived the war"
              : " fell to the enemy"),
      },
    ];
  });
  const mail = knownLetters(w).flatMap((e) => {
    const a = w.letters?.[e.id];
    if (a?.choice === undefined) return [];
    const r = e.paths[a.choice];
    return [
      {
        key: e.id,
        region: regionName(
          w,
          episodes.find((story) => story.key === e.district)!,
        ),
        title: e.title,
        voice: e.voice,
        art: letterArt(e),
        day: a.delivered ?? a.taken,
        intro: e.opening,
        path: r.action,
        result: r.ending,
        after: a.memory ?? a.receipt,
      },
    ];
  });
  return [...accounts, ...mail].sort((a, b) => a.day - b.day);
}

export function WarBook({ w }: { w: World }) {
  const pages = leaves(w);
  const [index, turn] = useState(0);
  const current = Math.min(index, pages.length - 1);
  const leaf = pages[current];
  const scroll = useRef<HTMLDivElement>(null);
  const ribbon = useRef<HTMLDivElement>(null);
  if (!leaf) return null;
  function show(n: number) {
    const i = Math.max(0, Math.min(pages.length - 1, n));
    turn(i);
    scroll.current?.scrollTo(0, 0);
    const strip = ribbon.current,
      button = strip?.children[i];
    if (strip && button instanceof HTMLElement)
      strip.scrollLeft =
        button.offsetLeft - (strip.clientWidth - button.offsetWidth) / 2;
  }
  return (
    <section
      className="warBook"
      aria-label="Illustrated endings"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          show(current + (e.key === "ArrowRight" ? 1 : -1));
        }
      }}
    >
      <header>
        <button
          disabled={!current}
          aria-label="Previous tale"
          onClick={() => show(current - 1)}
        >
          <ChevronLeft />
        </button>
        <div>
          <small>The King’s Road</small>
          <h2>Tales of Ironhold</h2>
        </div>
        <button
          disabled={current === pages.length - 1}
          aria-label="Next tale"
          onClick={() => show(current + 1)}
        >
          <ChevronRight />
        </button>
      </header>
      <div className="warBookScroll" ref={scroll}>
        <article key={leaf.key} aria-live="polite">
          <div className="warBookPlate">
            <div className="valleyScene" style={leaf.art} />
            <div>
              <small>
                Day {leaf.day} · {leaf.region}
              </small>
              <h3>{leaf.title}</h3>
              <span>{leaf.voice}</span>
            </div>
          </div>
          <div className="warBookText">
            <p>{leaf.intro}</p>
            <strong>{leaf.path}</strong>
            <p>{leaf.result}</p>
            {leaf.after && <aside>{leaf.after}</aside>}
          </div>
        </article>
      </div>
      <div className="folioRibbon" ref={ribbon}>
        {pages.map((p, i) => (
          <button
            key={p.key}
            title={p.title}
            aria-label={p.title}
            aria-current={current === i ? "page" : undefined}
            onClick={() => show(i)}
          >
            <span className="valleyScene" style={p.art} />
          </button>
        ))}
      </div>
      <footer>
        Page {current + 1} of {pages.length}
      </footer>
    </section>
  );
}
export function RegionEnding({ w }: { w: World }) {
  const ref = useRef<HTMLDialogElement>(null);
  const count = leaves(w).length;
  if (!count) return null;
  return (
    <>
      <button
        className="secondary openWarBook"
        onClick={() => ref.current?.showModal()}
      >
        <BookOpen size={18} /> Tales of Ironhold · {count} of{" "}
        {episodes.length + letters.length} settled
      </button>
      <dialog className="warBookModal" aria-label="Tales of Ironhold" ref={ref}>
        <WarBook w={w} />
        <button
          className="warBookClose"
          aria-label="Close endings"
          onClick={() => ref.current?.close()}
        >
          <X size={19} />
        </button>
      </dialog>
    </>
  );
}
