// Indexed by the existing set IDs. Visual families grant no extra set bonuses.
export const styles = [
  "bastion",
  "pyre",
  "bastion",
  "kite",
  "kite",
  "dawn",
  "dawn",
  "spire",
  "spire",
  "dawn",
  "spire",
  "eclipse",
  "eclipse",
  "eclipse",
  "pyre",
  "pyre",
  "kite",
  "bastion",
] as const;
export type ArmorStyle = (typeof styles)[number];
export const armors: Record<ArmorStyle, string> = {
  bastion: "Bastion",
  kite: "Stormwing",
  spire: "Frostspire",
  dawn: "Sunburst",
  eclipse: "Eclipse",
  pyre: "Pyre",
};
