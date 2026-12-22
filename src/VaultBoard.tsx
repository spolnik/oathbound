import type { Turn, Frame } from "./combat";
import {
  gateHex,
  ladders,
  ramparts,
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
  riders,
  ids,
  turn,
  move,
  highlight,
  target,
  units,
  signalling,
  classic,
}: {
  board: Vault;
  riders?: Frame["riders"];
  ids: number[];
  turn: Turn;
  move: (cell: number) => void;
  highlight?: number[];
  target?: (i: number) => void;
  units?: boolean[];
  signalling?: boolean;
  classic: boolean;
}) {
  const role = roles[ids[turn.actor]];
  return (
    <div
      className={classic ? "hexFallback" : "hexMount"}
      aria-label={board.line ? "Battlefield" : "Vault floor"}
      role="group"
    >
      {hexes.map((cell) => {
        const [x, z] = hexPoint(cell);
        const to = !signalling && turn.moves?.includes(cell);
        if (!classic && !to) return null;
        const forecast = board.danger.includes(cell);
        const ride = riders?.find((r) => r.column === cell % 9);
        const charge = riders?.some(
          (r) => !r.friendly && !r.relief && r.column === cell % 9,
        );
        const red = charge || turn.threats?.includes(cell) || forecast;
        const reach =
            highlight?.includes(cell) ??
            turn.firing?.includes(cell) ??
            reaches(cell, role),
          oil = board.oil.includes(cell),
          high = (board.line?.heights ?? ridges).includes(cell),
          shelter = cover(board, cell);
        const wet = board.line?.water.includes(cell),
          storm = board.line?.storm.includes(cell);
        const danger = red
          ? [
              forecast
                ? board.inferno
                  ? "Vault inferno"
                  : (board.omen ?? "Breath zone")
                : "",
              charge ? "Enemy charge" : "",
              turn.threats?.includes(cell) ? "Overwatch" : "",
            ]
              .filter(Boolean)
              .join(" · ")
          : "Safe";
        const bonus =
          shelter && board.inferno
            ? "Cover · 45% less damage"
            : high
              ? "High ground · +25% damage"
              : shelter
                ? board.line
                  ? "Cover · 30% less ranged damage"
                  : "Cover · 45% less damage"
                : oil
                  ? "Oil · ignites on contact"
                  : "";
        const rune = board.line?.rune;
        const objective = rune?.cell === cell;
        const label = [
          hexName(cell),
          objective
            ? rune.name + " rune · Hold at end of round " + rune.round
            : "",
          board.wall
            ? cell === gateHex
              ? board.wall.closed
                ? "Gate closed"
                : "Gate breached"
              : ladders.includes(cell)
                ? "Ladder · Climb ends movement"
                : ramparts.includes(cell)
                  ? "Battlements · Cover"
                  : ""
            : "",
          danger,
          storm
            ? "Storm rune · Charge attacks with lightning"
            : wet
              ? "Water · Conducts lightning"
              : "",
          bonus,
          reach ? "In reach" : "Out of reach",
        ]
          .filter(Boolean)
          .join(" · ");
        const unit = board.positions.indexOf(cell);
        const canPick = !!units?.[unit];
        const icon =
          !board.line && cell === roost
            ? "♛"
            : unit >= 0
              ? ids[unit] === 16
                ? "♛"
                : String(unit + 1)
              : board.basalt.includes(cell)
                ? "▲"
                : board.broken.includes(cell)
                  ? "×"
                  : !board.line && distance(cell, roost) < 2
                    ? ""
                    : red
                      ? "!"
                      : storm
                        ? "ϟ"
                        : board.line && reach
                          ? "✦"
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
            data-ride={ride ? (charge ? "danger" : "allied") : undefined}
            data-cell={cell}
            data-rune={objective ? rune.name : undefined}
            data-wall={
              board.wall && ramparts.includes(cell)
                ? ladders.includes(cell)
                  ? "ladder"
                  : "battlements"
                : undefined
            }
            data-storm={storm}
            data-wet={wet}
            data-danger={red}
            data-reach={reach}
            data-active={unit === turn.actor}
            data-rival={!!board.line && unit >= 4}
            data-watch={board.line?.watching[unit]}
            disabled={!to && !canPick}
            title={label}
            aria-label={
              (to ? "Move to " : canPick ? "Select unit at " : "") + label
            }
            onClick={() => (canPick ? target?.(unit) : move(cell))}
          >
            <span>{icon}</span>
          </button>
        );
      })}
    </div>
  );
}
