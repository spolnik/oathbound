import { attributes, roles, type Save } from "./game";
import { faction, factions } from "./factions";
import { effects, type Effect } from "./status";

const auras: Record<
  string,
  [string, keyof ReturnType<typeof attributes>, number]
> = {
  Guardian: ["+10% defense", "def", 0.1],
  Reaver: ["+7% attack", "atk", 0.07],
  Cleric: ["+15 resistance", "resistance", 15],
  Ranger: ["+6 crit chance", "crit", 6],
};
export const aura = (id: number) => auras[roles[id]];
const bonds: Record<
  number,
  [string, keyof ReturnType<typeof attributes>, number]
> = {
  1: ["HP", "hp", 0.025],
  3: ["SPD", "speed", 0.02],
  4: ["DEF", "def", 0.05],
  5: ["ATK", "atk", 0.025],
};
export function synergies(team: number[]) {
  return factions.flatMap(({ id, name }) => {
    const count = team.filter((i) => faction(i) === id).length;
    if (count < 2 || !bonds[id]) return [];
    const [stat, key, value] = bonds[id];
    return [
      {
        id,
        key,
        boost: value * (count - 1),
        label:
          name +
          " ×" +
          count +
          " · +" +
          value * 100 * (count - 1) +
          "% " +
          stat,
      },
    ];
  });
}
export function partyStats(s: Save, id: number, team = s.team) {
  const unit = attributes(s, id);
  const [, key, value] = aura(team[0]) ?? ["", "atk", 0];
  unit[key] =
    value >= 1 ? unit[key] + value : Math.round(unit[key] * (1 + value));
  for (const bond of synergies(team))
    if (bond.id === faction(id))
      unit[bond.key] = Math.round(unit[bond.key] * (1 + bond.boost));
  return unit;
}

type Event =
  | "opening"
  | "hurt"
  | "critical"
  | "kill"
  | "third"
  | "heal"
  | "wounded"
  | "basic"
  | "loss";
const triggers: Record<Event, string> = {
  opening: "At battle start",
  hurt: "After taking a critical hit",
  critical: "On a critical strike",
  kill: "On a direct kill",
  third: "Every third round at turn start",
  heal: "After restoring HP",
  wounded: "On first falling below half health",
  basic: "After a basic attack",
  loss: "When an ally falls",
};
type Passive = {
  name: string;
  text: string;
  event?: Event;
  effect?: Effect;
  party?: boolean;
};
function boon(
  name: string,
  event: Event,
  effect: Effect,
  party = false,
): Passive {
  return {
    name,
    event,
    effect,
    party,
    text:
      triggers[event] +
      ", gain " +
      effects[effect][0] +
      (party ? " for the whole party" : "") +
      " for " +
      (party ? "1 turn." : "2 turns."),
  };
}
const special = (name: string, text: string): Passive => ({ name, text });
// Indexed by permanent combatant ID. Special triggers resolve in the simulation.
export const passives: Passive[] = [
  special(
    "Last sentinel",
    "Once per battle, intercept a lethal direct hit aimed at an ally, leaving them at 1 HP and taking the remaining damage.",
  ),
  special(
    "Echo arrow",
    "Follow each allied skill crit with a 45% ATK arrow at the same foe or a survivor.",
  ),
  boon("Blood oath", "kill", "might"),
  boon("Dawn hymn", "heal", "ward", true),
  boon("Quickdraw", "basic", "crit"),
  boon("Hearthstone", "wounded", "guard", true),
  boon("Gentle light", "third", "regen", true),
  boon("Black feather", "critical", "haste"),
  boon("Lion’s defiance", "hurt", "counter"),
  special(
    "Red pursuit",
    "Take an extra turn after a killing blow with a skill, once per round.",
  ),
  boon("Sun banner", "kill", "crit", true),
  special(
    "Grace of dawn",
    "Once per battle, revive the first fallen ally at 35% health while Seraph lives.",
  ),
  boon("Ambush", "wounded", "crit"),
  boon("Pillage", "kill", "haste"),
  boon("Iron oath", "loss", "guard"),
  boon("Crown of thorns", "loss", "might", true),
  special(
    "Molten heart",
    "Below half health, gain 15% attack and unleash a charged breath. Every third action uses Burn for extra damage.",
  ),
  special(
    "Living inferno",
    "Direct strikes deal 5% more damage per Burn stack across all enemies.",
  ),
  boon("Black sacrament", "heal", "focus", true),
  boon("Needlepoint", "basic", "focus"),
  boon("Rootbound", "hurt", "guard"),
  boon("Dewfall", "heal", "regen"),
  boon("Thorn rush", "wounded", "haste"),
  boon("Frostveil", "opening", "ward"),
  boon("Talon sight", "critical", "focus"),
  boon("Wild dance", "critical", "might"),
  boon("Moonpool", "third", "ward", true),
  boon("Sky hunt", "critical", "crit", true),
  boon("Evergreen", "loss", "shield", true),
  boon("Stoneheart", "wounded", "regen"),
  boon("Fuse spark", "hurt", "crit"),
  boon("Bellows", "basic", "might"),
  boon("Amber prayer", "heal", "guard"),
  boon("Runic rhythm", "third", "crit"),
  boon("True bearing", "opening", "focus"),
  boon("Hammerfall", "wounded", "counter", true),
  boon("Hallowed halls", "third", "guard", true),
  boon("Ancestor steel", "opening", "guard", true),
  boon("Anvil chorus", "kill", "might", true),
  boon("Scuttle", "hurt", "haste"),
  boon("Scrap fury", "wounded", "might"),
  boon("Bottled thunder", "heal", "haste"),
  boon("Patch plate", "hurt", "regen"),
  boon("Grinning dart", "kill", "focus", true),
  boon("Riot", "loss", "crit"),
  boon("Pit law", "wounded", "immortal"),
  boon("Swamp tonic", "heal", "crit", true),
  boon("Hunt call", "kill", "haste", true),
  boon("War cry", "critical", "might", true),
  boon("Last spring", "loss", "regen", true),
  boon("Silver volley", "third", "focus", true),
  boon("Crown of leaves", "wounded", "ward", true),
  boon("Rune lock", "third", "shield"),
  boon("Deep chant", "heal", "ward"),
  boon("Cinder pact", "loss", "haste"),
  boon("Iron avalanche", "wounded", "might", true),
  boon("Mire step", "wounded", "focus"),
  boon("Hex brew", "heal", "might"),
  boon("Boar hide", "wounded", "shield"),
  boon("Clan vengeance", "loss", "counter", true),
  special("Furnace heart", "Restores 4% of max HP at the start of each turn."),
  boon("Glass mirror", "hurt", "ward"),
  boon("Geode", "third", "regen"),
  boon("Thunderhead", "third", "haste", true),
  boon("Wing buffet", "critical", "crit"),
  special(
    "Whiteout",
    "Every third action freezes the party. Below half health the storm also strips beneficial effects. Build Resistance.",
  ),
  special(
    "Soul tithe",
    "Every third action drains afflicted knights. Below half health, raise a fallen guard. Cleanse Blight or poison before the toll.",
  ),
  special(
    "Crucible",
    "Every third action crushes the party. Land eight direct hits to vent the furnace. Below half health it takes ten.",
  ),
];
