import { test, expect } from "vitest";
import { cues, synth, finishingBlow } from "../src/battleAudio";
import { bankLength, envelope, sampleRate } from "../src/foley";
import clips from "../src/foleyClips.json";
import { kit } from "../src/abilities";

test("weapon and worn material both shape a hit, independent of side", () => {
  for (const [id, launch, contact] of [
    [0, "blade", "edge"],
    [10, "axe", "cleave"],
    [5, "shield", "bash"],
    [18, "hex", "curse"],
    [1, "bow", "shaft"],
    [3, "magic", "spark"],
    [16, "fire", "boom"],
  ] as const) {
    const ids = [0, 12, 13, 16, id, 18];
    const hit = { actor: 4, change: [-10, -9, -8, -7, 0, -1] };
    expect(cues(ids, hit, "release").map((c) => c.sound)).toEqual([launch]);
    const hits = cues(ids, hit, "impact");
    expect(hits.map((c) => c.sound)).toEqual([
      contact,
      "plate",
      contact,
      "leather",
      contact,
      "mail",
      contact,
      "scales",
      contact,
      "cloth",
    ]);
    expect(hits.every((c) => c.level < 0.5)).toBe(true);
    expect(hits.at(-1)?.slot).toBe(5);
  }
  expect(
    cues([0, 1], { actor: 0, change: [0, -10] }, "impact").map((c) => c.sound),
  ).toEqual(["edge", "plate"]);
});

test("plate rings more strongly under steel than arrows and spells", () => {
  const ring = (id: number) => {
    const events = cues([id, 14], { actor: 0, change: [0, -10] }, "impact");
    return events.find((event) => event.sound === "plate")!.level;
  };
  expect(ring(0)).toBeGreaterThan(ring(1));
  expect(ring(1)).toBeGreaterThan(ring(3));
  expect(ring(3)).toBeGreaterThan(0);
});

test("a guardian can strike with a sword or bash with a shield", () => {
  const hit = { actor: 0, change: [0, -10] };
  expect(cues([0, 13], hit, "impact").map((c) => c.sound)).toEqual([
    "edge",
    "mail",
  ]);
  expect(
    cues([0, 13], { ...hit, skill: kit(0)[1] }, "impact").map((c) => c.sound),
  ).toEqual(["bash", "mail"]);
});

test("healing, fire arrows and burn ticks have distinct cues", () => {
  const ids = [17, 18];
  const hit = { actor: 0, change: [0, -5] };
  const tick = { ...hit, burnTick: true };
  const heal = { actor: 1, change: [0, 50], skill: kit(18)[1] };
  const sounds = (
    f: Parameters<typeof cues>[1],
    phase: Parameters<typeof cues>[2],
  ) => cues(ids, f, phase).map((c) => c.sound);
  expect(sounds({ ...hit, actor: -1 }, "release")).toEqual([]);
  expect(sounds(hit, "release")).toEqual(["bow", "fire"]);
  expect(sounds(tick, "release")).toEqual([]);
  expect(sounds(tick, "impact")).toEqual(["burn"]);
  expect(sounds(heal, "release")).toEqual(["heal"]);
  expect(sounds(heal, "impact")).toEqual(["chime"]);
});
test("all synthesized effects are audible, finite and fade to silence", () => {
  for (const name of [
    "blade",
    "axe",
    "shield",
    "hex",
    "cleave",
    "bash",
    "curse",
    "bow",
    "magic",
    "fire",
    "heal",
    "burn",
    "plate",
    "mail",
    "leather",
    "cloth",
    "scales",
    "edge",
    "shaft",
    "spark",
    "boom",
    "chime",
  ] as const) {
    const data = synth(name);
    expect(
      data.every((v) => Number.isFinite(v) && Math.abs(v) < 1),
      name,
    ).toBe(true);
    expect(
      data.some((v) => Math.abs(v) > 0.1),
      name,
    ).toBe(true);
    expect(Math.abs(data.at(-1)!), name).toBeLessThan(0.001);
  }
});

test("each physical sound has three independent cuts with silent padding between them", () => {
  let end = 0;
  for (const takes of Object.values(clips)) {
    expect(takes).toHaveLength(3);
    for (const [offset, length] of takes) {
      expect(offset).toBe(end);
      expect(length).toBeGreaterThan(sampleRate * 0.12);
      end = offset + length + 2048;
    }
  }
  expect(end / sampleRate).toBe(bankLength);
  for (const hit of [true, false]) {
    expect(envelope(4, hit).tail).toBeLessThan(envelope(2, hit).tail);
    expect(envelope(2, hit).tail).toBeLessThan(envelope(1, hit).tail);
  }
});
test("drain cannot strike its own caster and a multi-kill only triggers one fall", () => {
  const f = { actor: 0, change: [7, -10, -20], hp: [37, 0, 0] };
  expect(cues([0, 14, 13], f, "impact").map((c) => c.slot)).toEqual([
    1, 1, 2, 2,
  ]);
  expect(finishingBlow(f)).toBe(1);
  expect(finishingBlow({ ...f, tick: "poison" })).toBeUndefined();
  expect(finishingBlow({ ...f, hp: [37, 1, 3] })).toBeUndefined();
});
