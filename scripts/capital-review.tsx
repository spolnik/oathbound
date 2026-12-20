// A development-only review surface. Never load, advance or save a real campaign.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/cinzel/latin-600.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "../src/style.css";
import "../src/kingdom/kingdom.css";
import { WorkshopBook } from "../src/kingdom/Workshop";
import { CastleView } from "../src/kingdom/CastleView";
import { build, startWorld } from "../src/kingdom/world";
import { buildings, tierNames, tiers } from "../src/kingdom/town";

import { styles } from "../src/kingdom/wardStyle";
function example(tier: number, city = 0) {
  const { chapter, house } = styles[city];
  const world = startWorld(chapter, false, false, house),
    lord = world.sides[0];
  lord.castleTier = tier;
  lord.save.gold = 5000;
  lord.wood = lord.stone = 100;
  lord.built =
    tier === 1
      ? []
      : tier === 2
        ? [0, 1, 3, 4, 8]
        : buildings.map((_, id) => id);
  lord.upgrades = Object.fromEntries(
    lord.built.map((id) => [id, tier === 2 && id === 3 ? 1 : tier]),
  );
  return world;
}
const previewWorkshop = new URLSearchParams(location.search).has("workshops");
function Workshop() {
  const [room, inspect] = useState<{ id: number; tier: number } | undefined>(
    previewWorkshop ? { id: 3, tier: 2 } : undefined,
  );
  const [world, set] = useState(() => example(previewWorkshop ? 2 : 3)),
    lord = world.sides[0],
    tier = lord.castleTier!;
  const [city, setCity] = useState(0);
  const [serial, reset] = useState(0);
  const work = lord.work;
  function construct(id: number) {
    const next = structuredClone(world);
    if (build(next, 0, id)) {
      set(next);
      inspect(undefined);
    }
  }
  return (
    <section className="workshop">
      <div className="workbar">
        <select
          aria-label="Capital style"
          value={city}
          onChange={(e) => {
            const next = Number(e.target.value);
            setCity(next);
            set(example(tier, next));
            reset(serial + 1);
          }}
        >
          {styles.map(({ name }, i) => (
            <option key={i} value={i}>
              {name[0].toUpperCase() + name.slice(1)}
            </option>
          ))}
        </select>
        {[1, 2, 3].map((n) => (
          <button
            key={n}
            aria-pressed={tier === n}
            onClick={() => {
              set(example(n, city));
              reset(serial + 1);
            }}
          >
            {tiers[n]} · {tierNames[n]}
          </button>
        ))}
        <button onClick={() => inspect({ id: 3, tier })}>Workshops</button>
      </div>
      <div className="keepVista townScene">
        {room && (
          <WorkshopBook
            initial={room}
            w={world}
            close={() => inspect(undefined)}
            construct={construct}
          />
        )}

        <CastleView
          key={serial}
          w={world}
          inspect={(id, tier) => inspect({ id, tier })}
          construct={construct}
          locate={() => {}}
        />
        <div>
          <small>Castle workshop · Tier {tiers[tier]}</small>
          <h1>{styles[city].name}</h1>
          <p>
            {work
              ? buildings[work.id][0] + " · Ready day " + work.ready
              : tier === 1
                ? "Choose a plot to build."
                : "Select a building to inspect it."}
          </p>
        </div>
      </div>
      <div className="workbar">
        <output>Preview only · Your campaign save stays untouched.</output>
        <a href="/">Return to Oathbound</a>
      </div>
    </section>
  );
}
createRoot(document.getElementById("root")!).render(<Workshop />);
