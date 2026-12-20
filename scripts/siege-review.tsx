// A rehearsal on the real map. Campaign state stays in memory, separate
// from the player's chronicle. Reload to try the other defence.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/cinzel/latin-600.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "../src/style.css";
import { Realm } from "../src/kingdom/Kingdoms";
import { startWorld, sight } from "../src/kingdom/world";
import { chooseClaim } from "../src/kingdom/counterclaim";
import { xpAtLevel } from "../src/game";

function scenario() {
  const w = startWorld(
    0,
    false,
    true,
    undefined,
    "River",
    2,
    true,
    undefined,
    false,
    { rival: true, trials: [] },
  );
  w.day = 22;
  w.seenScenes = [0, 1];
  const [darius, aldric] = w.sides;
  aldric.wins = 20;
  aldric.seals = [10, 15];
  darius.seals = [28];
  darius.wins = 15;
  chooseClaim(w, "force");
  for (const id of [1, 2, 10, 15, 92]) w.map[id].owner = 1;
  for (const id of [28, 17, 36, 41]) w.map[id].owner = 0;
  darius.save.roster.push(5, 9, 10);
  for (const p of [darius, aldric]) {
    p.built = [0, 1, 2, 3, 6, 7];
    p.save.gold = 1600;
    p.save.shards = 400;
    for (const id of p.save.roster)
      p.save.xp[id] = xpAtLevel(
        p.save,
        p.save.team.includes(id)
          ? p === darius
            ? 14
            : 16
          : id === 11
            ? 7
            : 10,
      );
  }
  aldric.position = 107;
  aldric.seen = [...new Set([...aldric.seen, ...sight(w, 1)])];
  darius.seen = [...new Set([...darius.seen, ...sight(w, 0)])];
  return w;
}
function Rehearsal() {
  const [w, set] = useState(scenario);
  const leave = () => location.assign("/");
  return <Realm w={w} commit={set} back={leave} openDynasty={leave} />;
}
createRoot(document.getElementById("root")!).render(<Rehearsal />);
