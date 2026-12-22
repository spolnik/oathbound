import type { Turn } from "./combat";
import { sight } from "./skirmish";
import { attackRange, distance, meleeRole, reaches, type Vault } from "./vault";

// Use combat's actual target list for this square. Only forecast from legal
// destinations, including a taunt that comes into range after the move.
export function attackGuide(
  board: Vault,
  turn: Turn,
  role: string,
  index: number,
  target: number,
) {
  const origin = board.positions[turn.actor],
    limit = attackRange(board.line, origin, role);
  const option = turn.options[index];
  const taunter = turn.taunting.find((i) => i >= 4);
  const canHit = (from: number, i: number) =>
    board.line
      ? sight(board, from, board.positions[i], role)
      : reaches(from, role);
  const allowed = (cell: number) =>
    canHit(cell, target) &&
    (option.skill.group ||
      taunter === undefined ||
      target === taunter ||
      !canHit(cell, taunter));
  const reach = meleeRole(role) ? "Melee" : "Ranged";
  const label = reach + " · " + limit + (limit === 1 ? " hex" : " hexes");
  const away = distance(origin, board.positions[target]);
  const ready = option.targets.includes(target);
  const reason = ready
    ? "In range"
    : away > limit
      ? "Out of range"
      : !canHit(origin, target)
        ? board.wall
          ? "Wall blocks attack"
          : "Rock blocks shot"
        : "Taunted";
  const tiles = turn.moves?.filter(allowed) ?? [];
  return { label, away, limit, ready, reason, tiles, taunter };
}
