import {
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
export function Face({ id, save }: { id: number; save?: Save }) {
  return (
    <span
      title={names[id]}
      className={"face r" + ranks[id]}
      style={{
        backgroundPosition:
          ((id % 4) * 100) / 3 + "% " + (Math.floor(id / 4) * 100) / 3 + "%",
      }}
    >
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
    <span className="money" title={id === 6 ? "Gold" : "Oath shards"}>
      <Icon id={id} />
      {n.toLocaleString("en-US")}
    </span>
  );
}
