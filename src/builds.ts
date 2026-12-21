import { type Skill, kit } from "./abilities";
import { type Save, roles, knightLevel } from "./game";

// Persist stable catalog indices. Branch 0 specializes basics, 1 specializes cooldowns.
export const schools: Record<
  string,
  readonly [string, string, string, string, string, string]
> = {
  Guardian: [
    "Iron sentinel",
    "Shield wall",
    "Retaliation",
    "War marshal",
    "Breach",
    "Rally",
  ],
  Reaver: [
    "Pit fighter",
    "Blood blade",
    "Envenom",
    "Berserker",
    "Sunder",
    "Fervour",
  ],
  Ranger: ["Longbow", "Kindle", "Serpent", "Falconer", "Volley", "Quicksilver"],
  Cleric: ["Inquisitor", "Censure", "Mercy", "Oracle", "Chorus", "Absolution"],
  Mage: ["Invoker", "Kindle", "Serpent", "Archon", "Cascade", "Haste"],
};
export const forks: Record<string, readonly string[]> = {
  Guardian: [
    "Basic grants 12% Shield",
    "Basic grants Counterattack for one turn",
    "Attacking skills inflict Defense down for two turns",
    "Skills grant the weakest ally a 20% Shield",
  ],
  Reaver: [
    "Basic heals for 18% of damage",
    "Basic adds Poison",
    "Skills inflict Defense down for two turns",
    "Skills grant Attack up for two turns",
  ],
  Ranger: [
    "Basic adds Burn",
    "Basic adds Poison",
    "Skills hit all foes at 65% power or improve area power by 15%",
    "Skills recharge one turn sooner at 85% power",
  ],
  Cleric: [
    "Basic adds Burn",
    "Basic heals the weakest ally for 8% max HP",
    "Heals reach all allies at 70% power or improve group heals by 15%",
    "Skills cleanse allies and grant Regeneration when healing",
  ],
  Mage: [
    "Basic adds Burn",
    "Basic adds Poison",
    "Skills hit all foes at 65% power or improve area power by 15%",
    "Skills recharge one turn sooner at 85% power",
  ],
};
export const stones = [
  ["Garnet", "20% more power", "#fe7863"],
  ["Moonstone", "Shorten cooldown by one turn at 85% power", "#abc6ff"],
  ["Jade", "After casting gain a 12% Shield", "#71e1ad"],
  [
    "Dragonfire",
    "Add 2 Burn or grant Attack up on healing",
    "#ff963f",
    "Ashwing",
  ],
  [
    "Frost star",
    "Freeze the first target once per round or cleanse on healing",
    "#9beaff",
    "Ice Queen",
  ],
  [
    "Black lotus",
    "Add 2 Poison or grant Regeneration on healing",
    "#c995ff",
    "Lich Emperor",
  ],
  [
    "Sun core",
    "Hit or heal all targets at 70% power or boost group power by 25%",
    "#ffd777",
    "Magma Titan",
  ],
] as const;
export type Stone = {
  key: string;
  kind: number;
  owner?: number;
  skill?: number;
  taint?: "radiant" | "fractured";
};
type Focus = { root: 0 | 1; fork?: 0 | 1 };
export type Builds = {
  paths: Record<number, Focus>;
  stones: Stone[];
  misses: number[];
};
export function readBuild(s: Save): Builds {
  return (
    s.builds ?? {
      paths: {},
      stones: [0, 1, 2].map((kind) => ({ kind, key: "starter" + kind })),
      misses: [0, 0, 0, 0],
    }
  );
}
function edit(s: Save) {
  return (s.builds ??= readBuild(s));
}
export function choose(s: Save, id: number, root: 0 | 1, fork?: 0 | 1) {
  if (!s.roster.includes(id) || ![0, 1].includes(root) || !schools[roles[id]])
    return;
  if (
    fork !== undefined &&
    (![0, 1].includes(fork) ||
      knightLevel(s, id) < 8 ||
      s.builds?.paths[id]?.root !== root)
  )
    return;
  edit(s).paths[id] = { root, fork };
}
export const socketLimit = (s: Save, id: number) =>
  1 + Number(knightLevel(s, id) >= 12);
export function socket(s: Save, id: number, skill: number, key: string) {
  if (
    !s.roster.includes(id) ||
    !Number.isInteger(skill) ||
    !kit(id)?.[skill]?.cooldown
  )
    return false;
  const b = edit(s),
    stone = b.stones.find((g) => g.key === key),
    old = b.stones.find((g) => g.owner === id && g.skill === skill);
  if (key && (!stone || stone.owner !== undefined)) return false;
  if (
    key &&
    !old &&
    b.stones.filter((g) => g.owner === id).length >= socketLimit(s, id)
  )
    return false;
  if (old) {
    delete old.owner;
    delete old.skill;
  }
  if (stone) {
    stone.owner = id;
    stone.skill = skill;
  }
  return true;
}
export function corrupt(s: Save, key: string, random = Math.random) {
  const b = edit(s),
    g = b.stones.find((g) => g.key === key);
  if (!g || g.kind < 3 || g.taint || (s.ore ?? 0) < 8) return;
  s.ore! -= 8;
  const roll = random();
  if (roll < 0.2) {
    b.stones = b.stones.filter((x) => x !== g);
    return "Shattered";
  }
  g.taint = roll < 0.55 ? "fractured" : "radiant";
  return g.taint === "radiant" ? "Radiant" : "Fractured";
}
export function gemHint(s: Save, hall: number) {
  const n = 6 - (s.builds?.misses[hall + 1] ?? 0);
  return (
    "◆ " +
    stones[hall + 4][0] +
    " · " +
    (n === 1 ? "Guaranteed next win" : "18% · Guaranteed within " + n + " wins")
  );
}
export function bossGem(s: Save, hall: number, random = Math.random) {
  if (!Number.isInteger(hall) || hall < -1 || hall > 2) return;
  const b = edit(s),
    k = hall + 1;
  if (b.misses[k] < 5 && random() >= 0.18) {
    b.misses[k]++;
    return;
  }
  b.misses[k] = 0;
  const stone = { key: crypto.randomUUID(), kind: k + 3 };
  b.stones.push(stone);
  return stones[stone.kind][0];
}
export function trainRival(s: Save) {
  for (const id of s.team) {
    if (!schools[roles[id]]) continue;
    const root = (id % 2) as 0 | 1;
    choose(s, id, root);
    choose(s, id, root, (Math.floor(id / 2) % 2) as 0 | 1);
  }
  const b = edit(s);
  for (const g of b.stones
    .filter((g) => g.owner === undefined)
    .sort((a, b) => b.kind - a.kind)) {
    for (const id of s.team) {
      const slot = kit(id).findIndex(
        (a, k) =>
          a.cooldown && !b.stones.some((x) => x.owner === id && x.skill === k),
      );
      if (slot > 0 && socket(s, id, slot, g.key)) break;
    }
  }
}
export function combatKit(s: Save | undefined, id: number): readonly Skill[] {
  const b = s?.builds;
  if (!b) return kit(id);
  const path = b.paths[id],
    role = roles[id];
  return kit(id).map((base, k) => {
    const g = b.stones.find((g) => g.owner === id && g.skill === k);
    if (!g && (!path || Number(!!k) !== path.root)) return base;
    const skill = { ...base },
      notes: string[] = [];
    const power = (n: number) => (skill.power = Math.round(skill.power * n));
    const haste = () => {
      skill.cooldown = Math.max(1, skill.cooldown - 1);
      power(0.85);
    };
    function spread(n: number, bonus: number) {
      power(skill.group ? bonus : n);
      skill.group = true;
      delete skill.weakest;
    }
    if (path && Number(!!k) === path.root) {
      power(k ? 1.12 : 1.25);
      notes.push(schools[role][path.root * 3]);
      if (path.fork !== undefined) {
        const n = 2 * path.root + path.fork;
        const key = role + n;
        notes.push(schools[role][path.root * 3 + 1 + path.fork]);
        skill.trait = key;
        if (["Ranger0", "Mage0", "Cleric0"].includes(key))
          skill.burn = (skill.burn ?? 0) + 1;
        if (["Ranger1", "Mage1", "Reaver1"].includes(key))
          skill.poison = (skill.poison ?? 0) + 1;
        if (["Ranger2", "Mage2"].includes(key)) spread(0.65, 1.15);
        if (["Ranger3", "Mage3"].includes(key)) haste();
        if (key === "Cleric2" && skill.healing) spread(0.7, 1.15);
        if (key === "Cleric3" && skill.healing) skill.cleanse = true;
      }
    }
    if (g) {
      skill.stone = g.kind;
      notes.push(stones[g.kind][0] + (g.taint ? " · " + g.taint : ""));
      if (g.kind === 0) power(1.2);
      if (g.kind === 1) haste();
      if (g.kind === 3 && !skill.healing) skill.burn = (skill.burn ?? 0) + 2;
      if (g.kind === 4 && skill.healing) skill.cleanse = true;
      if (g.kind === 5 && !skill.healing)
        skill.poison = (skill.poison ?? 0) + 2;
      if (g.kind === 6) spread(0.7, 1.25);
      if (g.taint) power(g.taint === "radiant" ? 1.35 : 0.8);
    }
    skill.augments = notes.join(" · ");
    return skill;
  });
}
export function validBuild(s: Save) {
  const b = s.builds;
  if (
    s.gear.some(
      (g) =>
        g?.awakening !== undefined &&
        (!Number.isInteger(g.awakening) || g.awakening < 0 || g.awakening > 5),
    )
  )
    return false;
  if (b === undefined) return true;
  if (
    !b ||
    !b.paths ||
    typeof b.paths !== "object" ||
    Array.isArray(b.paths) ||
    !Array.isArray(b.stones) ||
    !Array.isArray(b.misses) ||
    b.misses.length !== 4 ||
    !b.misses.every((n) => Number.isInteger(n) && n >= 0 && n <= 5)
  )
    return false;
  const keys = new Set<string>(),
    taken = new Set<string>();
  return (
    Object.entries(b.paths).every(
      ([id, p]) =>
        String(+id) === id &&
        s.roster.includes(+id) &&
        p &&
        [0, 1].includes(p.root) &&
        (p.fork === undefined ||
          ([0, 1].includes(p.fork) && knightLevel(s, +id) >= 8)),
    ) &&
    b.stones.every((g) => {
      if (
        !g ||
        typeof g.key !== "string" ||
        !g.key ||
        keys.has(g.key) ||
        !Number.isInteger(g.kind) ||
        !stones[g.kind] ||
        (g.taint !== undefined &&
          (!["radiant", "fractured"].includes(g.taint) || g.kind < 3))
      )
        return false;
      keys.add(g.key);
      if (g.owner === undefined) return g.skill === undefined;
      const k = g.owner + "." + g.skill;
      if (
        taken.has(k) ||
        !s.roster.includes(g.owner) ||
        !Number.isInteger(g.skill) ||
        !kit(g.owner)?.[g.skill!]?.cooldown
      )
        return false;
      taken.add(k);
      return (
        b.stones.filter((x) => x?.owner === g.owner).length <=
        socketLimit(s, g.owner)
      );
    })
  );
}
