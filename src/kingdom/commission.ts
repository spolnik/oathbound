import { weaponFor, type Save, type Gear } from "../game";
import { remaining, cutRange } from "../gems";
import type { Glyph } from "./treasure";

export type Commission =
  { kind: "weapon"; knight: number; mark: Glyph } | { kind: "jewel" };
export const huntMarks: Record<number, readonly Glyph[]> = {
  [-1]: ["cinder", "hunter"],
  0: ["ward", "mercy"],
  1: ["briar", "hunter"],
  2: ["axe", "ward"],
};
export function validCommission(s: Save, hall: number, order: Commission) {
  if (!order || !huntMarks[hall]) return false;
  if (order.kind === "jewel") return remaining(s) === 1;
  return (
    order.kind === "weapon" &&
    s.roster.includes(order.knight) &&
    !!weaponFor(order.knight) &&
    huntMarks[hall].includes(order.mark)
  );
}
export function perfectCuts(g: Gear) {
  if (!g.jewel) return;
  for (const pair of g.subs) pair[1] = cutRange(g.plus, pair[0])[1];
}
