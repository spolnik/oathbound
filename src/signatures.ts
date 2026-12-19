import { veyr } from "./game";
import type { Skill } from "./abilities";
import type { Effect } from "./status";

type Aim = "party" | "ally" | "wave" | "hit";
// Keep game ID order. Buffs may be cast on uninjured units. A single-target
// blessing adds a small heal so it also has a use when renewing the buff.
const moves: [string, Effect, Aim, number, number][] = [
  ["Stonebridge wall", "guard", "party", 40, 4], // Aldric
  ["Hawkeye", "focus", "party", 40, 4], // Rowan
  ["Wolf bite", "rend", "hit", 125, 3], // Gareth
  ["Seven bells", "regen", "party", 40, 4], // Elara
  ["Courier's rush", "haste", "party", 40, 4], // Finn
  ["Oak door", "counter", "ally", 70, 3], // Osric
  ["Golden chime", "ward", "party", 40, 4], // Imani
  ["Scaffold chains", "slow", "wave", 60, 4], // Corvin
  ["Lion's riposte", "counter", "party", 40, 4], // Darius
  ["Ruby sight", "crit", "party", 40, 4], // Isolde
  ["King's command", "might", "party", 40, 4], // Edric
  ["Last light", "immortal", "ally", 85, 5], // Seraph
  ["Pocket sand", "blind", "hit", 125, 3], // Outlaw
  ["Rust blade", "weak", "hit", 125, 3], // Raider
  ["Iron silence", "frail", "hit", 125, 3], // Blackguard
  ["Winter's claim", "rot", "wave", 60, 4], // Dread King
  ["Scorching gale", "rend", "hit", 90, 3], // Ashwing
  ["Sunfire brand", "burn", "hit", 105, 3], // Flamus
  ["Veil of ruin", "frail", "wave", 60, 4], // Malrec
  ["Briar venom", "poison", "hit", 105, 3], // Lethiel
  ["Living bark", "guard", "ally", 70, 3], // Oryn
  ["Moonwell", "regen", "ally", 70, 3], // Nimue
  ["Silver dusk", "blind", "wave", 60, 4], // Talan
  ["Mirror vow", "counter", "ally", 70, 3], // Eirwen
  ["Hornet venom", "poison", "hit", 105, 3], // Faelar
  ["Crimson harvest", "rot", "hit", 125, 3], // Sylra
  ["Ebb tide", "ward", "party", 40, 4], // Ithil
  ["North star", "crit", "party", 40, 4], // Vaelis
  ["Summer eternal", "immortal", "ally", 85, 5], // Caladren
  ["Iron rebound", "counter", "ally", 70, 3], // Borin
  ["Chalk mark", "rend", "hit", 125, 3], // Svala
  ["Copper fever", "burn", "hit", 105, 3], // Durgan
  ["Deep spring", "regen", "party", 40, 4], // Helvi
  ["Fault line", "slow", "wave", 60, 4], // Runa
  ["True bore", "focus", "party", 40, 4], // Keld
  ["Frost mantle", "ward", "party", 40, 4], // Magna
  ["Banked embers", "regen", "ally", 70, 3], // Ormund
  ["Holdfast", "guard", "party", 40, 4], // Brynja
  ["Thunderclap", "rend", "wave", 60, 4], // Thorek
  ["Nettle sap", "poison", "hit", 105, 3], // Pik
  ["Chain drag", "slow", "hit", 125, 3], // Rakka
  ["Swamp tonic", "haste", "party", 40, 4], // Mizzi
  ["Razor fence", "counter", "ally", 70, 3], // Korr
  ["Viper spit", "poison", "wave", 46, 4], // Nix
  ["Crushing roar", "weak", "wave", 60, 4], // Ghor
  ["Storm drums", "haste", "party", 40, 4], // Zetha
  ["Fever smoke", "blind", "wave", 60, 4], // Grib
  ["Widow's kiss", "poison", "wave", 46, 4], // Veska
  ["Blood banner", "might", "party", 40, 4], // Rhaz
  ["Bitter pollen", "poison", "wave", 46, 4], // Naeris
  ["Broken flight", "dull", "wave", 60, 4], // Aelthorn
  ["Throne of leaves", "immortal", "ally", 85, 5], // King Aurelion
  ["Sealed gate", "guard", "party", 40, 4], // Rune Warden
  ["Amethyst curse", "frail", "wave", 60, 4], // Haldra
  ["Forge sparks", "burn", "wave", 46, 4], // Vorn
  ["Mountain blood", "might", "party", 40, 4], // King Durgrim
  ["Mire dart", "poison", "hit", 105, 3], // Bog Skulker
  ["Marsh hex", "rot", "wave", 60, 4], // Skrit
  ["Spite oath", "counter", "party", 40, 4], // Vorga
  ["Cinder crown", "burn", "wave", 46, 4], // King Mardok
  ["Pyre of dawn", "burn", "wave", 54, 3],
  ["Still tide", "freeze", "hit", 130, 3],
  ["Bastion of roots", "shield", "party", 35, 4],
  ["Tempest decree", "shock", "wave", 52, 4],
  ["Barbed tail", "poison", "hit", 86, 3],
  ["Winter edict", "slow", "wave", 52, 4],
  ["Pale harvest", "rot", "wave", 52, 4],
  ["Shatter steel", "rend", "wave", 56, 4],
];
export const signatures: Skill[] = moves.map(
  ([name, effect, aim, power, cooldown], id) => ({
    name,
    effect,
    power,
    cooldown,
    group: aim === "wave" || aim === "party",
    healing: aim === "party" || aim === "ally",
    duration:
      effect === "freeze" ||
      effect === "shock" ||
      effect === "immortal" ||
      (effect === "counter" && aim === "party")
        ? 1
        : 2,
    ...(effect === "burn" || id === 16
      ? { burn: id === 17 || id === veyr ? 3 : id === 16 ? 1 : 2 }
      : {}),
    ...(effect === "poison" ? { poison: aim === "wave" ? 1 : 2 } : {}),
  }),
);
