import { createBattle, openingLine, type Field, type Siege } from "./combat";
import { baseForce } from "./kingdom/citadels";
import { trialRune } from "./contests";
import { type Save } from "./game";
import { grounds, omenFor, declare, huntRoom, type Formation } from "./hunt";
import { deploy, layouts, setup, valid, type Terrain } from "./kingdom/tactics";
import { encounter, type Mode } from "./modes";
import { approach } from "./routes";
import { newVault, type Vault } from "./vault";

// Each road leads to a defended capital. Travel lanes have different
// hazards even when the chapter uses the same landscape.
const forest = "Forest edge",
  pass = "High ground",
  ford = "River crossing",
  wall = "Battlements",
  cave = "Caverns";
const routes: Terrain[][] = [
  [forest, pass, ford, wall, wall],
  [forest, forest, ford, pass, wall],
  [pass, ford, cave, pass, wall],
  [forest, ford, pass, forest, wall],
  [pass, cave, ford, cave, wall],
  [ford, cave, pass, wall, wall],
];
export type Engine = Siege["engine"];
export const engineForce = (siege: Siege, engine: Engine) =>
  siege.force + baseForce(engine) - baseForce(siege.engine);
export function siegePlan(engine: Engine, gate: number, tower: number): Siege {
  return {
    friendly: true,
    engine,
    gate,
    max: gate,
    force: baseForce(engine),
    archers: 2,
    tower,
    reserves: 1,
  };
}
export function planBattle(
  save: Save,
  mode: Mode,
  stage: number,
  slots?: number[],
  engine?: Engine,
) {
  const run = mode === "Expedition" ? save.run : undefined;
  const team = run?.team ?? save.team;
  const { title, chapter, foes, lv, boss } = encounter(save, mode, stage);
  const road = approach(mode);
  const rune = mode === "Tower" ? trialRune(stage + 1) : undefined;
  const vault = foes.length === 1 && foes[0] === 16;
  const omen = omenFor(foes[0]);
  const terrain =
    grounds[mode]?.[0] ??
    rune?.terrain ??
    (mode === "Campaign"
      ? routes[chapter][stage % 5]
      : omen
        ? foes[0] === 65
          ? pass
          : foes[0] === 66
            ? forest
            : cave
        : routes[(run?.floor ?? 0) % 6][stage]);
  const plan = save.adventurePlan;
  const prior =
    plan &&
    Array.isArray(plan.team) &&
    plan.team.length === 4 &&
    valid(plan.slots)
      ? team.map((id) => plan.slots[plan.team.indexOf(id)])
      : undefined;
  const formation = valid(slots)
    ? slots
    : valid(prior)
      ? prior
      : deploy(team, layouts.Flanks);
  const chosen = engine ?? (plan?.engine === "Catapult" ? "Catapult" : "Ram");
  const gate = 120 + chapter * 20 + 35 * (save.difficulty ?? 0);
  const siege: Siege | undefined =
    mode === "Campaign" && boss
      ? siegePlan(chosen, gate, 6 + chapter)
      : undefined;
  const field: Field = {
    adventureDepth: stage,
    foes,
    lv,
    boss,
    siege,
    rune,
    skirmish: !road && !vault,
    hunt: !!road || !!omen,
    vault,
    tactics: { terrain, slots: formation },
  };
  return { team, title, road, formation, chosen, field, terrain, omen };
}

export function previewBattle(
  save: Save,
  mode: Mode,
  stage: number,
  slots?: number[],
  engine?: Engine,
  wave = 1,
) {
  const plan = planBattle(save, mode, stage, slots, engine);
  return previewField(
    plan,
    mode,
    wave,
    mode === "Expedition" ? save.run?.health : undefined,
  );
}

export function previewField(
  plan: ReturnType<typeof planBattle>,
  mode: Mode,
  wave = 1,
  health = plan.field.initialHealth,
) {
  const { road, team, field, omen } = plan;
  const ids = [...team, ...(road?.guards ?? []), ...field.foes];
  const deployment = setup(field.tactics!, ids);
  const board: Vault =
    field.vault && (!road || wave === 3)
      ? newVault(ids.length, field.drake?.black, health)
      : road && wave > 1
        ? huntRoom(mode, wave, deployment)!
        : openingLine(ids, deployment, field, mode, !!road)!;
  if (omen && (!road || wave === 3) && board.line)
    declare(board as Formation, omen, health ?? [1, 1, 1, 1], false);
  return {
    ...plan,
    terrain: (road && grounds[mode]?.[wave - 1]) ?? plan.terrain,
    board,
    ids,
    health,
    goal: deployment.goal,
  };
}
export function adventureBattle(
  save: Save,
  stage: number,
  random = Math.random,
  mode: Mode = "Campaign",
) {
  const { field, road } = planBattle(save, mode, stage);
  return createBattle(save, stage, random, mode, road ?? null, field);
}

// Economy and progression simulations use the same path as Begin battle.
export function simulate(...args: Parameters<typeof adventureBattle>) {
  const battle = adventureBattle(...args);
  while (battle.turn) battle.advance();
  return { frames: battle.frames, ids: battle.ids, won: battle.won };
}
