import { recoveryDay } from "./injuries";
import type { World, Lord } from "./world";
import { keepTier, extraMovement } from "./town";
import { strongholds } from "./citadels";
import { home, type Side } from "./realms";

// The selected command stays in the original save fields so old saves, routes,
// party management and pending fights all share a single source of truth.
export type Army = {
  id: number;
  position: number;
  moves: number;
  destination?: number;
  team: number[];
};
export const stride = 125;
export const healthyAllowance = (p: Lord) => 2 * stride + extraMovement(p);
export const allowance = (p: Lord, team = p.save.team) =>
  recoveryDay(p, team)
    ? Math.floor(healthyAllowance(p) / 2)
    : healthyAllowance(p);
export const moves = (p: Lord, team = p.save.team) =>
  allowance(p, team) / stride;
export function limitMarch(p: Lord) {
  if (!p.defeatedOn) return;
  p.moves = Math.min(p.moves, moves(p));
  for (const army of p.companies ?? [])
    army.moves = Math.min(army.moves, moves(p, army.team));
}
export const left = (p: Pick<Army, "moves">) => Math.round(p.moves * stride);
export const activeId = (p: Lord) => p.command ?? 0;
export const current = (p: Lord): Army => ({
  id: activeId(p),
  position: p.position,
  moves: p.moves,
  destination: p.destination,
  team: p.save.team,
});
export const armies = (p: Lord) =>
  [current(p), ...(p.companies ?? [])].sort((a, b) => a.id - b.id);
export const companyAt = (p: Lord, position: number) =>
  p.position === position
    ? current(p)
    : p.companies?.find((a) => a.position === position);
export const deployedElsewhere = (p: Lord) => [
  ...(p.companies?.flatMap((a) => a.team) ?? []),
  ...(p.save.away ?? []),
];
export const assigned = (p: Lord) => [
  ...p.save.team,
  ...deployedElsewhere(p),
  ...(p.garrison ?? []),
];
export const reserves = (p: Lord) => {
  const duty = new Set(assigned(p));
  return p.save.roster.filter((id) => !duty.has(id));
};
export function fieldTeam(team: number[]) {
  return team.length === 4
    ? team
    : [...team, ...[14, 13, 12].filter((id) => !team.includes(id))].slice(0, 4);
}
function activate(p: Lord, a: Army) {
  p.command = a.id;
  p.position = a.position;
  p.moves = a.moves;
  p.save.team = a.team;
  if (a.destination === undefined) delete p.destination;
  else p.destination = a.destination;
}
export function selectArmy(w: World, s: Side, id: number) {
  if (w.pending || w.winner !== undefined) return false;
  const p = w.sides[s];
  if (activeId(p) === id) return true;
  const slot = p.companies?.findIndex((a) => a.id === id) ?? -1;
  if (!p.companies || slot < 0) return false;
  const a = p.companies[slot];
  p.companies[slot] = current(p);
  activate(p, a);
  return true;
}
export const commission = 320;
export function recruitingTowns(w: World, s: Side) {
  const p = w.sides[s];
  if (!w.grand || keepTier(p) > 1) return strongholds(w, s);
  return w.map.flatMap((v, i) =>
    v.kind === "V" &&
    v.owner === s &&
    !w.sides.some((other) => !other.court?.fallen && companyAt(other, i))
      ? [i]
      : [],
  );
}
export function companyLimit(w: World, s: Side) {
  if (!s && w.reign?.trials.includes("lone")) return 1;
  const p = w.sides[s];
  if (!w.grand || keepTier(p) > 1) return keepTier(p);
  return armies(p).length > 1 || recruitingTowns(w, s).length ? 2 : 1;
}
export function muster(
  w: World,
  s: Side,
  team: number[],
  id?: number,
  at = home[s],
) {
  const p = w.sides[s];
  if (
    w.pending ||
    w.winner !== undefined ||
    !team.length ||
    team.length > 4 ||
    new Set(team).size !== team.length
  )
    return false;
  const list = armies(p),
    army = list.find((a) => a.id === id);
  const pool = reserves(p);
  if (army) pool.push(...army.team);
  if (team.some((k) => !pool.includes(k))) return false;
  if (id !== undefined) {
    if (!army) return false;
    if (id === activeId(p)) p.save.team = [...team];
    else army.team = [...team];
    limitMarch(p);
    return true;
  }
  const vacant = [0, 1, 2].find(
    (k) => k < companyLimit(w, s) && !list.some((a) => a.id === k),
  );
  if (vacant === undefined || !recruitingTowns(w, s).includes(at)) return false;
  if (keepTier(p) === 1) {
    if (p.save.gold < commission) return false;
    p.save.gold -= commission;
  }
  (p.companies ??= []).push({
    id: vacant,
    team: [...team],
    position: at,
    moves: moves(p, team),
  });
  return true;
}
export function disband(w: World, s: Side, id: number) {
  const p = w.sides[s],
    a = armies(p).find((a) => a.id === id);
  if (
    w.pending ||
    w.winner !== undefined ||
    !a ||
    !id ||
    (s === 0 && w.opening?.purse === "escort" && w.opening.escort === id) ||
    a.position !== home[s] ||
    left(a) < allowance(p, a.team)
  )
    return false;
  if (id === activeId(p)) selectArmy(w, s, 0);
  if (p.ambushes) p.ambushes = p.ambushes.filter((k) => k !== id);
  if (p.retreats) delete p.retreats[id];
  if (p.fieldLosses) delete p.fieldLosses[id];
  p.companies = p.companies?.filter((a) => a.id !== id);
  return true;
}
