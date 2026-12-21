import type { Gear, Save } from "./game";
import { heirloomIndex, heirloomFor } from "./kingdom/heirlooms";

// Indexed by the persisted heirloom catalog. Each effect is resolved by the combat simulation.
export const gifts = [
  "Every heal grants a 14% Shield for two turns.",
  "Every third attack becomes five arrows at 55% ATK, cycling through living foes.",
  "Once per battle, a kill raises all fallen allies at 25% HP.",
  "While shielded, freeze the first melee attacker each round for one turn.",
  "Once per battle, rise at 40% HP and Burn every enemy twice.",
  "When a foe dies, gain Crit up for two turns.",
  "Critical hits add two stacks of Burn.",
  "Open with Accuracy up and Resistance up for three turns.",
  "Open with Counterattack for two turns.",
  "Deal 40% more damage to enemies below half health.",
  "Open with a Shield worth 30% of max HP for three turns.",
  "Every second attack adds two stacks of Poison.",
  "Each third round cleanse the party of Poison and Blight.",
  "When your Shield is struck, Slow the attacker for two turns.",
  "Heals grant Speed up for two turns.",
  "Basic attacks grant Accuracy up to all allies for two turns.",
  "Deal 30% more damage while shielded.",
  "Reflect 25% of direct damage as a swarm of glass bees. The bees Poison the attacker.",
  "The first attack against a full-health foe deals 60% more damage.",
  "Every heal also grants Regeneration for two turns.",
  "Every fourth attack grants Immortal for one turn.",
  "Open with a 10% Shield on every ally for two turns.",
  "Open with party Resistance up for two turns.",
  "Direct strikes against a Shield inflict Defense down for two turns.",
  "Direct strikes inflict Attack down for one turn.",
  "Critical hits add two stacks of Poison.",
  "Each third round grant Regeneration to all allies for two turns.",
  "Open with two stacks of Burn on all enemies.",
  "Every third attack inflicts Shock for one turn.",
  "On a kill spread at least two stacks of Poison to every surviving foe.",
] as const;
export const awake = (g: Gear) => g.awakening === 5 && !!heirloomFor(g);
export const awakenedId = (g: Gear) =>
  awake(g) ? heirloomIndex(g.regalia) : -1;
export function temperHeirlooms(s: Save, team: number[]) {
  const changed: string[] = [];
  for (const g of s.gear) {
    if (
      g.owner === null ||
      !team.includes(g.owner) ||
      !heirloomFor(g) ||
      awake(g)
    )
      continue;
    g.awakening = (g.awakening ?? 0) + 1;
    if (awake(g)) changed.push(g.regalia!);
  }
  return changed;
}
