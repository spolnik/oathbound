import type { Lord } from "./world";
export const keepId = 9;
export const keepTier = (p: Lord) => p.castleTier ?? 1;
export const buildingLevel = (p: Lord, id: number) =>
  id === keepId
    ? keepTier(p)
    : p.built.includes(id)
      ? (p.upgrades?.[id] ?? 1)
      : 0;
