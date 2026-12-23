export const pieces = [
  {
    id: "coalheart" as const,
    name: "Coalheart",
    kind: "Sword",
    lore: "The smith quenched the steel three times. The line down its heart still burns.",
    ability: "Ember guard",
    effect:
      "Your first direct hit on a burning foe each turn spends one Burn to shield you.",
    pair: "Pair with a fast Cinder Signet wearer to kindle your target before you strike.",
  },
  {
    id: "signet" as const,
    name: "Cinder Signet",
    kind: "Ring",
    lore: "Two horns curl around the last coal carried out of the ruined forge.",
    ability: "Kindling",
    effect:
      "Your first critical strike each turn attempts to inflict Burn. The target can resist.",
    pair: "If a teammate carries Coalheart, kindle an unburned foe with two stacks. One survives their next turn.",
  },
  {
    id: "reliquary" as const,
    name: "Reliquary of Ash",
    kind: "Amulet",
    lore: "An obsidian shard hangs from the cage. It rings like a bell when someone draws on the flame.",
    ability: "Ash to life",
    effect:
      "When an ally spends Burn, heal your most wounded ally once per round.",
    pair: "Let a swordsman spend Burn with Coalheart. Burn expiring on its own won’t trigger the heal.",
  },
  {
    id: "ashes" as const,
    name: "Ashes of the First King",
    kind: "Legendary amulet",
    lore: "Five rubies were set into the dead king’s crown. When the last one burns, his guard returns.",
    ability: "Funeral pyre",
    effect:
      "Your kills against burning enemies blast the two nearest foes for 30% of the fallen enemy’s max HP. Blast kills chain.",
    pair: "At +16, every fifth blast calls the King’s Guard. He strikes immediately and again next round, following you between waves.",
    range: "of your ATK per strike by the Guard.",
  },
  {
    id: "rimewall" as const,
    name: "Rimewall",
    kind: "Shield · Osric",
    lore: "The last window of the cathedral still holds the cold of the night its bells fell silent.",
    ability: "Glass sanctuary",
    effect:
      "Begin with a two-turn Shield. Each round, turn the first Freeze on your side into a one-turn Shield for its target.",
    pair: "Carry it against the Ice Magus. If several allies face Freeze at once, only the first is protected.",
    range: "of the protected knight’s max HP.",
  },
  {
    id: "vesper" as const,
    name: "Vesper",
    kind: "Cleric staff",
    lore: "Each feather bears the name of a pilgrim who found shelter at the frozen gates.",
    ability: "The pilgrim’s vow",
    effect:
      "After a healing skill restores HP, shield the teammate with the lowest health percentage for one turn.",
    pair: "Your healing skills restore 30% less to you. Bring another source of healing for the bearer.",
    range: "of the protected teammate’s max HP.",
  },
  {
    id: "thornwake" as const,
    name: "Thornwake",
    kind: "Bow",
    lore: "The two serpents grew from the same grave. What one devours, the other remembers.",
    ability: "Passing venom",
    effect:
      "Attempt Poison on your first surviving target each turn. Kill a poisoned enemy with a direct hit to pass up to three stacks to the healthiest survivor.",
    pair: "Give your archer Accuracy. Let a second poisoner seed targets before the killing shot.",
    range: "chance to inflict Poison before resistance.",
  },
  {
    id: "sunderspark" as const,
    name: "Sunderspark",
    kind: "Axe",
    lore: "The smith split the obsidian before it cooled. The fault still glows like a vein of molten ore.",
    ability: "Fault line",
    effect:
      "Direct hits deal extra damage for each of Burn and Poison present on the target.",
    pair: "Let a Signet bearer and a Thornwake archer strike first. Both ailments together double the bonus.",
    range: "extra damage per ailment.",
  },
];
