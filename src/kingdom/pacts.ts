import type { World } from "./world";
export type Treaty = "War" | "Neutral" | "Truce" | "Alliance";
export type Pact = {
  status: Treaty;
  expires?: number;
  since: number;
  lastDefeat?: number;
  offer?: { status: "Alliance" | "Truce"; until: number };
  approached?: number;
};
export const key = (a: number, b: number) =>
  Math.min(a, b) + "-" + Math.max(a, b);
export function pact(w: World, a: number, b: number): Pact {
  const existing = w.council?.pacts[key(a, b)];
  if (existing && (!existing.expires || existing.expires > w.day))
    return existing;
  return {
    status:
      a === b
        ? "Alliance"
        : a < 2 && b < 2
          ? "War"
          : existing?.expires
            ? "War"
            : "Neutral",
    since: existing?.expires ?? 1,
  };
}
