import { Axe, Flame, BowArrow, Cross, Shield } from "lucide-react";
import {
  roles,
  type Save,
  type Gear,
  names,
  knightLevel,
  ranks,
  rarity,
  slots,
  sets,
} from "./game";
export type Update = (fn: (next: Save) => void) => void;
const symbols = {
  Dragon: Flame,
  Guardian: Shield,
  Ranger: BowArrow,
  Reaver: Axe,
  Cleric: Cross,
};
export function RoleBadge({ id }: { id: number }) {
  const role = roles[id] as keyof typeof symbols;
  const Symbol = symbols[role];
  return (
    <span
      className={"roleBadge " + role}
      title={role}
      role="img"
      aria-label={role}
    >
      <Symbol strokeWidth={2.5} />
    </span>
  );
}
export function Face({ id, save }: { id: number; save?: Save }) {
  return (
    <span
      title={names[id]}
      className={"face " + (id >= ranks.length ? "enemyRank" : "r" + ranks[id])}
      style={
        id === 16
          ? {
              backgroundImage: "url(/ashwing-face.webp)",
              backgroundSize: "cover",
            }
          : {
              backgroundPosition:
                ((id % 4) * 100) / 3 +
                "% " +
                (Math.floor(id / 4) * 100) / 3 +
                "%",
            }
      }
    >
      <RoleBadge id={id} />
      {save && <b>{knightLevel(save, id)}</b>}
    </span>
  );
}
export function Icon({ id }: { id: number }) {
  return (
    <span
      aria-hidden
      className="icon"
      style={{
        backgroundPosition:
          (id % 3) * 50 + "% " + Math.floor(id / 3) * 50 + "%",
      }}
    />
  );
}
export function Item({ g }: { g: Gear }) {
  return (
    <span className={"item r" + g.rank}>
      <Icon id={g.slot} />
      <span>
        <small>
          {rarity[g.rank]} · {"★".repeat(g.tier)}
        </small>
        {sets[g.set]} {slots[g.slot]} +{g.plus}
        {g.owner !== null && <em> · {names[g.owner]}</em>}
      </span>
    </span>
  );
}
export function Currency({ id, n }: { id: number; n: number }) {
  return (
    <span className="money" title={id === 6 ? "Gold" : "Gems"}>
      <Icon id={id} />
      {n.toLocaleString("en-US")}
    </span>
  );
}
