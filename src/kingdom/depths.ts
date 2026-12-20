import type { World } from "./world";
import { home, seedKey } from "./realms";
import { left, stride, activeId } from "./armies";
import { randomFor } from "./land";
import { revealArmy } from "./warfare";

export type Underground = {
  seen: number[];
  cleared: number[];
  party?: { id: number; node: number; entry: number };
  message?: string;
};
export const passageCost = 35;
export function passages(w: World) {
  const rng = randomFor(seedKey(w.seed) + w.chapter * 431 + 907);
  const exits = new Map<number, number>([[5, home[0]]]);
  for (const east of [false, true]) {
    const mines = w.map.flatMap((v, i) =>
      v.kind === "O" && (w.grand ? v.x > 7 : i % 9 > 4) === east ? [i] : [],
    );
    const pick = mines[Math.floor(rng() * mines.length)];
    if (pick !== undefined) exits.set(east ? 9 : 10, pick);
  }
  const chambers = Array.from({ length: 15 }, (_, id) => {
    const col = id % 5,
      row = Math.floor(id / 5);
    const surface = exits.get(id);
    const kind =
      surface !== undefined
        ? "exit"
        : col === 2 || id === 4 || id === 12
          ? "guard"
          : id === 14 || id === 0
            ? "treasury"
            : rng() < 0.5
              ? "crystal"
              : "ore";
    const name =
      surface !== undefined
        ? w.map[surface].name
        : kind === "guard"
          ? [
              "Hollow bastion",
              "The red watch",
              "Iron vault",
              "Sunless court",
              "The abyss",
            ][Math.floor(rng() * 5)]
          : kind === "treasury"
            ? "Lost treasury"
            : kind === "crystal"
              ? "Star crystal"
              : "Ore vein";
    return {
      id,
      surface,
      kind,
      name,
      links: [] as number[],
      x: 11 + 19 * col + (rng() - 0.5) * 5,
      y: 17 + row * 32 + (rng() - 0.5) * 9,
    };
  });
  function join(a: number, b: number) {
    chambers[a].links.push(b);
    chambers[b].links.push(a);
  }
  for (let i = 0; i < 15; i++) {
    if (i % 5 !== 4) join(i, i + 1);
    if (i < 10 && (i % 5 === 0 || i % 5 === 4 || rng() < 0.56)) join(i, i + 5);
  }
  return chambers;
}
export function entrance(w: World) {
  const p = w.sides[0];
  return passages(w).find(
    (c) => c.surface === p.position && w.map[p.position]?.owner === 0,
  );
}
function arrive(w: World, id: number) {
  const d = w.depths!,
    room = passages(w)[id],
    p = w.sides[0];
  d.party!.node = id;
  d.seen = [...new Set([...d.seen, id, ...room.links])];
  const first = !d.cleared.includes(id);
  if (first) d.cleared.push(id);
  d.message = room.name;
  if (!first) return;
  if (room.kind === "treasury") {
    p.save.gold += 280;
    d.message += " · +280 gold";
  }
  if (room.kind === "crystal") {
    p.save.shards += 65;
    d.message += " · +65 gems";
  }
  if (room.kind === "ore") {
    p.save.ore = (p.save.ore ?? 0) + 8;
    d.message += " · +8 ore";
  }
}
export function descend(w: World) {
  const p = w.sides[0],
    entry = entrance(w);
  if (!entry || w.pending || w.winner !== undefined || w.depths?.party)
    return false;
  const d: Underground = (w.depths ??= { seen: [], cleared: [] });
  d.party = { entry: p.position, node: entry.id, id: activeId(p) };
  delete p.destination;
  revealArmy(p);
  arrive(w, entry.id);
  return true;
}
export function travelBelow(w: World, id: number) {
  const p = w.sides[0],
    d = w.depths,
    a = d?.party;
  if (
    !d ||
    !a ||
    w.pending ||
    w.winner !== undefined ||
    activeId(p) !== a.id ||
    left(p) < passageCost
  )
    return false;
  const rooms = passages(w);
  if (!rooms[a.node].links.includes(id)) return false;
  p.moves = (left(p) - passageCost) / stride;
  if (rooms[id].kind === "guard" && !d.cleared.includes(id)) {
    w.pending = { type: "neutral", attacker: 0, at: a.entry, underground: id };
  } else arrive(w, id);
  return true;
}
export function clearChamber(w: World, id: number, won: boolean) {
  if (!w.depths?.party) return;
  if (won) arrive(w, id);
  else delete w.depths.party;
}
export function sentries(id: number) {
  return id === 7
    ? [14, 60, 64, 14]
    : id === 2
      ? [18, 13, 14, 12]
      : [14, 64, 13, 14];
}
