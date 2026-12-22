import type { Turn } from "./combat";
import {
  hexName,
  hexPoint,
  hexes,
  cover,
  reaches,
  ridges,
  roost,
  distance,
  type Vault,
} from "./vault";
import { roles } from "./game";

export function VaultBoard({
  board,
  ids,
  turn,
  move,
  classic,
}: {
  board: Vault;
  ids: number[];
  turn: Turn;
  move: (cell: number) => void;
  classic: boolean;
}) {
  const role = roles[ids[turn.actor]];
  return (
    <div
      className={classic ? "hexFallback" : "hexMount"}
      aria-label="Vault floor"
      role="group"
    >
      {hexes.map((cell) => {
        const [x, z] = hexPoint(cell);
        const to = turn.moves?.includes(cell);
        if (!classic && !to) return null;
        const red = board.danger.includes(cell);
        const reach = reaches(cell, role),
          oil = board.oil.includes(cell),
          high = ridges.includes(cell),
          shelter = cover(board, cell);
        const danger = red ? "Breath zone" : "Safe";
        const bonus = high
          ? "High ground · +25% damage"
          : shelter
            ? "Cover · 45% less damage"
            : oil
              ? "Oil · ignites on contact"
              : "";
        const label = [
          hexName(cell),
          danger,
          bonus,
          reach ? "In reach" : "Out of reach",
        ]
          .filter(Boolean)
          .join(" · ");
        const unit = board.positions.indexOf(cell);
        const icon =
          cell === roost
            ? "♛"
            : unit >= 0
              ? ids[unit] === 16
                ? "♛"
                : String(unit + 1)
              : board.basalt.includes(cell)
                ? "▲"
                : board.broken.includes(cell)
                  ? "×"
                  : distance(cell, roost) < 2
                    ? ""
                    : red
                      ? "!"
                      : high
                        ? "↑"
                        : shelter
                          ? "◇"
                          : oil
                            ? "◆"
                            : reach
                              ? "✦"
                              : "•";
        return (
          <button
            key={cell}
            style={
              classic
                ? { left: 50 + x * 6.4 + "%", top: 50 + z * 13 + "%" }
                : { left: x * 100, top: z * 100 }
            }
            type="button"
            className="hexTarget"
            data-cell={cell}
            data-danger={red}
            data-reach={reach}
            data-active={unit === turn.actor}
            disabled={!to}
            title={label}
            aria-label={(to ? "Move to " : "") + label}
            onClick={() => move(cell)}
          >
            <span>{icon}</span>
          </button>
        );
      })}
    </div>
  );
}
