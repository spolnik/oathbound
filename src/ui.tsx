import { heirloomIndex } from "./kingdom/heirlooms";
import { describeMark } from "./kingdom/treasure";
import { weapons } from "./game";
import { portrait } from "./art";
import {
  Swords,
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
  weaponSlot,
  type Weapon,
  weaponOf,
  gearName,
  family,
  isRing,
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
export function Face({
  id,
  save,
  label,
  black,
}: {
  id: number;
  save?: Save;
  label?: string;
  black?: boolean;
}) {
  return (
    <span
      title={label ?? names[id]}
      data-dragon={id === 16 ? (black ? "black" : "red") : undefined}
      className={"face " + (ranks[id] < 0 ? "enemyRank" : "r" + ranks[id])}
      style={portrait(id)}
    >
      <RoleBadge id={id} />
      {save && <b>{knightLevel(save, id)}</b>}
    </span>
  );
}
export function Icon({
  id,
  gear = false,
  weapon,
}: {
  id: number;
  gear?: boolean;
  weapon?: Weapon;
}) {
  if (gear && id > weaponSlot)
    return (
      <span
        aria-hidden
        className="gearArt vacantJewel"
        style={{
          backgroundImage:
            "url(/hoard/" + (isRing(id) ? "signet" : "reliquary") + ".webp)",
        }}
      />
    );
  if (gear && id === weaponSlot) {
    return weapon ? (
      <svg
        className="weaponIcon"
        width="38"
        height="38"
        aria-hidden="true"
        viewBox="0 0 100 100"
      >
        <use href={"/weapons.svg#" + weapon} />
      </svg>
    ) : (
      <Swords className="weaponIcon" size={28} color="#ffdd91" />
    );
  }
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
export function HeirloomArt({ index }: { index: number }) {
  const iron = index < 5,
    cell = iron ? index : index - 5;
  const cols = iron ? 3 : 5,
    rows = iron ? 2 : 5;
  return (
    <span
      aria-hidden
      className="gearArt namedGear"
      style={{
        backgroundImage: iron
          ? "url(/hoard/ironhold.webp)"
          : "url(/hoard/heirlooms.webp)",
        backgroundSize: cols * 100 + "% " + rows * 100 + "%",
        backgroundPosition:
          ((cell % cols) * 100) / (cols - 1) +
          "% " +
          (Math.floor(cell / cols) * 100) / (rows - 1) +
          "%",
      }}
    />
  );
}
export function GearArt({ g }: { g: Gear }) {
  const index = heirloomIndex(g.regalia);
  if (index >= 0) return <HeirloomArt index={index} />;
  const key = g.treasure ?? g.jewel;
  if (key)
    return (
      <span
        aria-hidden
        className="gearArt namedGear"
        style={{ backgroundImage: "url(/hoard/" + key + ".webp)" }}
      />
    );
  return <EquipmentArt slot={g.slot} weapon={weaponOf(g)} />;
}
export function EquipmentArt({
  slot,
  weapon,
}: {
  slot: number;
  weapon?: Weapon;
}) {
  const i = slot < weaponSlot ? slot : 6 + weapons.indexOf(weapon ?? "sword");
  return (
    <span
      aria-hidden
      className="gearArt"
      style={{
        backgroundPosition:
          ((i % 4) * 100) / 3 + "% " + Math.floor(i / 4) * 50 + "%",
      }}
    />
  );
}
export function Item({ g }: { g: Gear }) {
  return (
    <span className={"item r" + g.rank}>
      <GearArt g={g} />
      <span>
        <small>
          {rarity[g.rank]} · {"★".repeat(g.tier)}
          {g.affixes && " · " + g.affixes.length + " affixes"}
        </small>
        {g.inscription && (
          <b className="foundMark">{describeMark(g.inscription).name} · </b>
        )}
        {family(g)} {gearName(g)} +{g.plus}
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
