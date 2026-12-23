import { companyAt } from "./armies";
import { belfry, clans, freed } from "./cinder";
import { hostile } from "./diplomacy";
import { boardFor, range } from "./land";
import { holdingSight, sightings, type World } from "./world";

// Report sightings inside the same radius used for a holding's vision.
// Proximity alone cannot establish a route through fog or across a river.
export function chorusWatch(w: World) {
  const c = w.cinder;
  if (!c || freed(w) !== 2 || w.winner !== undefined) return;
  const board = boardFor(w);
  const enemies = sightings(w).filter((r) => r.live && hostile(w, 0, r.side));
  const posts = [{ at: belfry, name: "Bell House" }, ...clans].map(
    ({ at, name }, i) => {
      const held = w.map[at].owner === 0;
      const sworn = !i || c.sworn.includes(i - 1);
      const guard = companyAt(w.sides[0], at)?.team[0];
      const nearby = held
        ? enemies.filter(
            (r) =>
              range(board.at(at), board.at(r.at), board.cols) <= holdingSight,
          )
        : [];
      return { at, name, held, sworn, guard, nearby };
    },
  );
  const halls = posts.slice(1).filter((p) => p.held && p.sworn).length;
  const danger =
    posts.find((p) => p.nearby.length && p.sworn && p.guard === undefined) ??
    posts.find((p) => p.nearby.length && p.sworn);
  return { posts, halls, danger };
}
