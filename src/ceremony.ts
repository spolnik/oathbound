import { ranks } from "./game";

// Leave the recorded draw order intact. Only the presentation order changes.
export function processional(ids: number[], wide: boolean) {
  if (!ids.length) return [];
  const order = ids.map((_, i) => i);
  const star = order.reduce((a, b) => (ranks[ids[a]] > ranks[ids[b]] ? a : b));
  order.splice(order.indexOf(star), 1);
  const waves: number[][] = [];
  while (order.length) waves.push(order.splice(0, wide ? 3 : 2));
  waves.push([star]);
  return waves;
}
