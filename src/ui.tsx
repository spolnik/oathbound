import { portrait } from "./art";
import {
  Sword,
  WandSparkles,
  Bird,
  Axe,
  Flame,
  BowArrow,
  Cross,
  Shield,
} from "lucide-react";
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
  Mage: WandSparkles,
  Wyvern: Bird,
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
      className={"face " + (ranks[id] < 0 ? "enemyRank" : "r" + ranks[id])}
      style={portrait(id)}
    >
      <RoleBadge id={id} />
      {save && <b>{knightLevel(save, id)}</b>}
    </span>
  );
}
export function Icon({ id, gear = false }: { id: number; gear?: boolean }) {
  if (gear && id === 6)
    return <Sword className="weaponIcon" size={28} color="#ffdd91" />;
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
      <Icon id={g.slot} gear />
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
