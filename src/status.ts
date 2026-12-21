// Magnitudes are fractions except crit, Accuracy and Resistance, which use points.
export const effects = {
  freeze: ["Freeze", "Cannot act or counterattack"],
  shock: ["Shock", "Only basic attacks are available. Cannot counterattack"],
  shield: [
    "Shield",
    "Absorbs damage up to its remaining strength (15% of max HP from skills)",
  ],
  guard: ["Defense up", "+35% DEF"],
  rend: ["Defense down", "−30% DEF"],
  might: ["Attack up", "+20% ATK"],
  weak: ["Attack down", "−20% ATK"],
  focus: ["Accuracy up", "+25 Accuracy"],
  blind: ["Accuracy down", "−30 Accuracy"],
  ward: ["Resistance up", "+30 Resistance"],
  frail: ["Resistance down", "−25 Resistance"],
  crit: ["Crit up", "+25 points of crit chance"],
  dull: ["Crit down", "−25 points of crit chance"],
  haste: ["Speed up", "+30% Speed"],
  slow: ["Speed down", "−25% Speed"],
  immortal: ["Immortal", "Cannot fall below 1 HP"],
  counter: ["Counterattack", "Strikes back for 65% ATK after direct hits"],
  regen: ["Regeneration", "Heals 8% max HP at turn start"],
  rot: ["Blight", "Halves all healing received"],
  poison: ["Poison", "4% max HP per stack for 2 turns, up to 5 stacks"],
  burn: ["Burn", "3% max HP per stack at turn start, then one expires"],
} as const;
export type Effect = keyof typeof effects;
export type Status = {
  kind: Effect;
  source: number;
  turns: number;
  capacity?: number;
};
export const isDot = (key: Effect) => key === "poison" || key === "burn";
export const control = (kind: Effect) => kind === "freeze" || kind === "shock";
export const shieldHP = (list: Status[]) =>
  list.find((s) => s.kind === "shield")?.capacity ?? 0;
export const harmful = new Set<Effect>([
  "freeze",
  "shock",
  "rend",
  "weak",
  "blind",
  "frail",
  "dull",
  "slow",
  "rot",
  "poison",
  "burn",
]);
const opposites: Partial<Record<Effect, Effect>> = {
  guard: "rend",
  might: "weak",
  focus: "blind",
  ward: "frail",
  crit: "dull",
  haste: "slow",
};
export function applyEffect(list: Status[], next: Status) {
  const kind = next.kind;
  if (isDot(kind)) {
    if (kind === "poison" && list.filter((s) => s.kind === kind).length >= 5)
      list.splice(
        list.findIndex((s) => s.kind === kind),
        1,
      );
  } else {
    const replaced = list.findIndex(
      (s) =>
        s.kind === kind ||
        s.kind === opposites[kind] ||
        opposites[s.kind] === kind,
    );
    if (replaced >= 0) list.splice(replaced, 1);
  }
  list.push(next);
}
export function effective<
  T extends {
    atk: number;
    def: number;
    speed: number;
    crit: number;
    accuracy: number;
    resistance: number;
  },
>(base: T, list: Status[]) {
  if (!list.length) return base;
  const has = (kind: Effect) => list.some((s) => s.kind === kind);
  return {
    ...base,
    atk: base.atk * (has("might") ? 1.2 : has("weak") ? 0.8 : 1),
    def: base.def * (has("guard") ? 1.35 : has("rend") ? 0.7 : 1),
    speed: base.speed * (has("haste") ? 1.3 : has("slow") ? 0.75 : 1),
    crit: Math.max(0, base.crit + (has("crit") ? 25 : has("dull") ? -25 : 0)),
    accuracy: Math.max(
      0,
      base.accuracy + (has("focus") ? 25 : has("blind") ? -30 : 0),
    ),
    resistance: Math.max(
      0,
      base.resistance + (has("ward") ? 30 : has("frail") ? -25 : 0),
    ),
  };
}
export const effectChance = (accuracy: number, resistance: number) =>
  Math.min(100, Math.max(20, 90 + accuracy - resistance));
export const hasEffect = (list: Status[], kind: Effect) =>
  list.some((s) => s.kind === kind);
export function badges(list: Status[]) {
  const result = new Map<Effect, number>();
  for (const { kind, turns } of list)
    result.set(kind, isDot(kind) ? (result.get(kind) ?? 0) + 1 : turns);
  return [...result];
}
