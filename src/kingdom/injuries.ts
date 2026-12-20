import type { Lord } from "./world";
import { recoverDays, injuryPenalty } from "./town";

// Keep ordinary casualties separate from a rout. A lost fight usually spends
// today's movement, so the first reduced allowance is issued tomorrow.
export function injure(
  p: Lord,
  id: number,
  day: number,
  lost: boolean,
  medicine: boolean,
) {
  const days = Math.max(1, recoverDays(p) - Number(medicine));
  if (lost) (p.defeatedOn ??= {})[id] = day;
  p.hurt[id] = Math.max(p.hurt[id] ?? 0, day + days + Number(lost));
}
export function recover(p: Lord, day: number) {
  if (!p.defeatedOn) return;
  for (const id of Object.keys(p.defeatedOn).map(Number))
    if (!(p.hurt[id] > day)) delete p.defeatedOn[id];
}
export function heal(p: Lord, id: number) {
  delete p.hurt[id];
  if (p.defeatedOn) delete p.defeatedOn[id];
}
export function injuryDays(p: Lord, id: number, day: number) {
  return Math.max(
    0,
    (p.hurt[id] ?? 0) - day - Number(p.defeatedOn?.[id] === day),
  );
}
export function recoveryDay(p: Lord, team = p.save.team) {
  let until = 0;
  if (p.defeatedOn)
    for (const id of team)
      if (p.defeatedOn[id] !== undefined)
        until = Math.max(until, p.hurt[id] ?? 0);
  return until;
}
export function hpLoss(p: Lord, id: number, day: number) {
  if (!injuryDays(p, id, day)) return 0;
  return injuryPenalty(p, p.defeatedOn?.[id] !== undefined);
}
