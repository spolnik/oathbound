import { buildings, type World } from "./world";

// Coordinates are keyed by the existing building IDs in each campaign save.
export const plots = [
  [-4.6, -0.9],
  [4.6, -3.9],
  [-4.55, 1.8],
  [4.65, 1.85],
  [-4.6, -3.9],
  [4.65, -0.95],
  [0, 5.55],
  [2.4, 3.98],
  [-2.4, 3.98],
] as const;

export function capitalPlots(w: World) {
  const { built, work } = w.sides[0];
  return buildings.map(([name, , , , , duration], id) => {
    const [x, z] = plots[id];
    const complete = built.includes(id);
    const active = !complete && work?.id === id;
    const days = active ? Math.max(0, work.ready - w.day) : 0;
    return {
      id,
      name,
      x,
      z,
      complete,
      active,
      days,
      progress: complete ? 1 : active ? Math.max(0, 1 - days / duration) : 0,
    };
  });
}
export type Plot = ReturnType<typeof capitalPlots>[number];
