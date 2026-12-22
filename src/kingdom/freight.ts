import type { World, navigation } from "./world";
import { production } from "./realms";
import { tw, th } from "./paint";

type Chart = ReturnType<typeof navigation>;

// One illustration of freight per visible road, regardless of how many
// estates use it. Player-ordered supply caravans remain separate map units.
export function shipments(w: World, nav: Chart) {
  const { board, sites, supply, allowed } = nav;
  if (!w.grand) return [];
  const used = new Set<number>();
  for (const [id, site] of sites) {
    if (site.owner !== 0 || !production[site.kind] || !supply.linked.has(id))
      continue;
    let at = id;
    while (supply.parent.has(at) && !used.has(at)) {
      const next = supply.parent.get(at)!;
      if (!sites.has(next)) break;
      used.add(at);
      at = next;
    }
  }
  return board.trackEnds.flatMap(([a, b], index) => {
    const from =
      supply.parent.get(a) === b
        ? a
        : supply.parent.get(b) === a
          ? b
          : undefined;
    if (
      from === undefined ||
      !used.has(from) ||
      board.roads[index].some(
        (k) => !allowed[k] || (board.surface[k] === "bridge" && !nav.roads[k]),
      )
    )
      return [];
    const to = from === a ? b : a;
    // The cable ferry can join two sites with no overland track. Only use
    // real roads (including the cleared crossings) for wheels.
    const curve = board.tracks[index];
    let length = 0;
    const points: string[] = [];
    for (let i = 0; i < curve.length; i += 1) {
      const idx = from === a ? i : curve.length - 1 - i;
      const p = curve[idx],
        prev = curve[idx + (from === a ? -1 : 1)];
      if (prev) length += Math.hypot((p.x - prev.x) * tw, (p.y - prev.y) * th);
      if (i % 4 === 0 || i === curve.length - 1)
        points.push(
          Math.round((p.x + 0.5) * tw) + " " + Math.round((p.y + 0.5) * th),
        );
    }
    const west = board.map[from].x > board.map[to].x;
    return [
      {
        from,
        to,
        west,
        index,
        seconds: length / 29,
        path: "M" + points.join(" L"),
      },
    ];
  });
}
