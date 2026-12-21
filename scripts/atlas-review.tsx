// Development-only viewer. All explored ground belongs to a disposable world.
import { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/cinzel/latin-600.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "../src/style.css";
import "../src/kingdom/kingdom.css";
import { Atlas, type Journey } from "../src/kingdom/Atlas";
import { startWorld, navigation } from "../src/kingdom/world";
import { land } from "../src/kingdom/land";
import { campaign, home } from "../src/kingdom/realms";
import { episodes, seatOfStory } from "../src/kingdom/valleys";
import { tierNames, tiers } from "../src/kingdom/town";

function survey(chapter: number, tier: number) {
  const w = startWorld(chapter, false, false, undefined, "Highroad", 2, true);
  const p = w.sides[0],
    b = land(chapter, w.seed, true);
  p.seen = w.map.map((_, id) => id);
  p.scouted = [];
  for (let y = 0; y <= b.rows; y += 10)
    for (let x = 0; x < b.cols; x += 10)
      p.scouted.push(Math.min(y, b.rows - 1) * b.cols + x);
  w.day = 2;
  p.castleTier = tier;
  p.built =
    tier === 1
      ? []
      : tier === 2
        ? [0, 1, 3, 7, 8]
        : [0, 1, 2, 3, 4, 5, 6, 7, 8];
  p.upgrades = Object.fromEntries(p.built.map((i) => [i, tier]));
  if (tier === 2) p.work = { id: 4, ready: 4 };
  if (!chapter) {
    const gold = w.opening!.payroll;
    for (const id of [gold, 19, 74, 95, w.opening!.mill]) w.map[id].owner = 0;
    w.map[gold].repairsUntil = 4;
  }
  const sites = new Map([[home[0], campaign[chapter].homeland]]);
  if (!chapter) {
    const labels = [
      "Courier’s stable",
      "Bell abbey",
      "Watermill",
      "Free city",
      "Ferryman’s wharf",
      "Signal tower",
      "Crown estates",
      "Gate foundry",
    ];
    episodes.forEach((e, i) => sites.set(seatOfStory(w, e), labels[i]));
    sites.set(w.opening!.payroll, "Repair crew");
  }
  if (w.cinder)
    for (const id of [11, 29, 15, 33, 3, 41]) sites.set(id, w.map[id].name);
  if (w.karth) {
    for (const id of w.karth.lifts)
      if (id !== home[0]) sites.set(id, "Lift · " + w.map[id].name);
    for (const kind of ["O", "V", "B"]) {
      const id = w.map.findIndex((v, i) => v.kind === kind && !sites.has(i));
      if (id >= 0) sites.set(id, w.map[id].name);
    }
  }
  if (w.emerald) {
    for (const [k, r] of w.emerald.roads.entries()) {
      sites.set([9, 29, 33][k], "House " + (k + 1));
      sites.set(r.spring, "Spring " + (k + 1));
    }
    sites.set(w.emerald.tree, "Council Oak");
    w.emerald.roads[0].oath = "Pledged";
    w.emerald.decree = { house: 0, until: 3 };
    w.emerald.roads[2].oath = "Cut";
  }
  if (w.winter)
    for (const [k, l] of w.winter.lanes.entries()) {
      sites.set(l.beacons[0], "West beacon " + k);
      sites.set(l.beacons[1], "East beacon " + k);
      sites.set(l.village, "Sled camp " + k);
      p.seals.push(l.beacons[0]);
    }
  if (w.bells) {
    sites.set(w.bells.source, "Buried bell");
    sites.set(w.bells.shrines[0], "Sanctuary");
    sites.set(w.bells.verses[0], "Verse ruin");
    sites.set(27, "Palisade");
    sites.set(10, "Village");
    sites.set(
      w.map.findIndex((v) => v.kind === "B"),
      "War camp",
    );
  }
  for (const [id, v] of b.extras) if (v.kind === "P") sites.set(id, v.name);
  sites.set(home[1], campaign[chapter].citadel);
  return { w, sites };
}
function Proof() {
  const [chapter, setChapter] = useState(0),
    [tier, setTier] = useState(3),
    [selected, select] = useState(home[0]),
    [serial, focus] = useState(1),
    [clean, hide] = useState(false);
  const [journey, ride] = useState<Journey>();
  const { w, sites } = useMemo(() => survey(chapter, tier), [chapter, tier]);
  function patrol() {
    const nav = navigation(w, 0);
    const path = w.map
      .map((_, id) => nav.plan(id)?.steps ?? [])
      .sort((a, b) => b.length - a.length)[0]
      .slice(0, 16);
    const steps = [w.sides[0].position, ...path];
    jump(steps[0]);
    ride({
      side: 0,
      steps: [...steps, ...steps.slice(0, -1).reverse()],
      next: w,
    });
  }
  const jump = (id: number) => {
    ride(undefined);
    select(id);
    focus((n) => n + 1);
  };
  return (
    <section className="proof" data-clean={clean || undefined}>
      <header>
        <strong>Grand atlas</strong>
        <select
          aria-label="Campaign"
          value={chapter}
          onChange={(e) => {
            setChapter(+e.target.value);
            jump(home[0]);
          }}
        >
          {campaign.map((c, id) => (
            <option value={id} key={id}>
              {c.homeland}
            </option>
          ))}
        </select>
        <select
          aria-label="Landmark"
          value={sites.has(selected) ? selected : ""}
          onChange={(e) => jump(+e.target.value)}
        >
          <option value="" disabled>
            Jump to…
          </option>
          {[...sites].map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        {[1, 2, 3].map((n) => (
          <button
            key={n}
            aria-pressed={n === tier}
            onClick={() => {
              setTier(n);
              jump(home[0]);
            }}
          >
            {tiers[n]} · {tierNames[n]}
          </button>
        ))}
        <button onClick={patrol} disabled={!!journey}>
          Ride out
        </button>
        <button aria-pressed={clean} onClick={() => hide(!clean)}>
          {clean ? "Show markers" : "Hide markers"}
        </button>
      </header>
      <Atlas
        key={chapter}
        w={w}
        selected={selected}
        select={select}
        recenter={serial}
        order={jump}
        lead={() => jump(home[0])}
        journey={journey}
        arrive={() => ride(undefined)}
      />
      <footer>
        <span>Preview only · Drag to pan and scroll to zoom</span>
        <a href="/scripts/capital-review.html">Castle workshop</a>
        <a href="/">Play Oathbound</a>
      </footer>
    </section>
  );
}
createRoot(document.getElementById("root")!).render(<Proof />);
