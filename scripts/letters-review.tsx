// Local art and copy review using two disposable end-of-war histories.
// The application and its storage layer are never mounted here.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/cinzel/latin-600.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "../src/style.css";
import { WarBook } from "../src/kingdom/Epilogue";
import { episodes, seatOfStory } from "../src/kingdom/valleys";
import { letters, takeLetter, deliverLetter } from "../src/kingdom/letters";
import { startWorld } from "../src/kingdom/world";
import { production } from "../src/kingdom/realms";

function history(branch: 0 | 1) {
  const w = startWorld(0, false, false, undefined, "River", 2, true);
  const p = w.sides[0];
  p.seen = w.map.map((_, id) => id);
  w.opening!.purse = branch ? "seized" : "delivered";
  w.opening!.millChoice = branch ? "lumber" : "ferry";
  w.hall!.freed = true;
  const arrive = (i: number) => {
    p.position = i;
    const site = w.map[i];
    if (production[site.kind]) site.owner = 0;
    else site.next = w.day + 7;
  };
  for (const episode of episodes) {
    arrive(seatOfStory(w, episode));
    (w.regions ??= {})[episode.key] = {
      first: branch,
      opened: w.day++,
      second: branch,
      answered: w.day++,
      close: "service",
    };
    for (const e of letters.filter((e) => e.district === episode.key)) {
      arrive(e.from);
      if (!takeLetter(w, e.id)) throw Error(e.title);
      const r = e.paths[branch];
      w.day++;
      arrive(r.at);
      if (r.needs === "fort") w.map[r.at].fortified = true;
      if (r.needs === "pledge") w.road!.pledges[0].push(r.at);
      if (!deliverLetter(w, e.id, branch)) throw Error(e.title);
      w.day++;
    }
  }
  w.winner = 0;
  return w;
}
const endings = [history(0), history(1)];
function Compare() {
  const [choice, choose] = useState(0);
  return (
    <>
      <div className="compare">
        <span>Story preview · Sample histories · Spoilers</span>
        {[0, 1].map((i) => (
          <button key={i} aria-pressed={choice === i} onClick={() => choose(i)}>
            Ending {i ? "II" : "I"}
          </button>
        ))}
      </div>
      <WarBook w={endings[choice]} />
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Compare />);
