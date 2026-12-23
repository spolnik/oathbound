// Compare paired marches, with the same seeds, strategies and difficulty.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const inputs = process.argv.slice(2);
assert(inputs.length, "Provide at least one --trace-fields JSONL file");
const sum = (items) => items.reduce((n, x) => n + x, 0);
function median(days) {
  if (!days.length) return "—";
  days.sort((a, b) => a - b);
  return (
    (days[Math.floor(days.length / 2)] +
      days[Math.floor((days.length - 1) / 2)]) /
    2
  );
}
let keys;
for (const file of inputs) {
  const bytes = readFileSync(file);
  const wars = bytes
    .toString(bytes[0] === 255 ? "utf16le" : "utf8")
    .replace(/^\uFEFF/, "")
    .trim()
    .split(/\r?\n/)
    .map((line) => JSON.parse(line));
  const cases = new Set(
    wars.map((w) => [w.seed, w.veteran, w.strategy].join("/")),
  );
  assert.equal(wars.length, cases.size, "Duplicate trials");
  if (keys) assert.deepEqual(keys, cases, "Mismatched samples");
  keys = cases;
  for (const w of wars)
    assert.equal(
      w.fieldDefeats,
      w.fields?.filter((f) => !f.won).length ?? 0,
      "Rerun with --trace-fields",
    );
  for (const veteran of [false, true]) {
    const rows = wars.filter((w) => w.veteran === veteran);
    if (!rows.length) continue;
    const fields = rows.flatMap((w) => w.fields ?? []);
    const losses = fields.filter((f) => !f.won);
    const wings = losses.filter((f) => f.rows[0].id !== 0);
    const orders = fields.filter((f) => f.marchOrder?.dest === f.at);
    const forecasts = Object.fromEntries(
      ["Advantage", "Even match", "Outmatched"].map((risk) => {
        const sample = orders.filter((f) => f.marchOrder.risk === risk);
        return [
          risk,
          { attacks: sample.length, wins: sample.filter((f) => f.won).length },
        ];
      }),
    );
    const repeatGround = {
      losses: 0,
      defenses: 0,
      thirdLosses: 0,
      worstChain: 0,
    };
    const repeatCompany = { losses: 0, defenses: 0, differentSite: 0 };
    for (const w of rows) {
      const byGround = new Map(),
        byCompany = new Map();
      for (const f of w.fields ?? []) {
        const previous = byGround.get(f.at);
        const id = f.rows[0].id;
        const routed = byCompany.get(id);
        if (f.won) {
          byCompany.delete(id);
          byGround.delete(f.at);
          continue;
        }
        if (routed && f.day - routed.day < 7) {
          repeatCompany.losses++;
          if (f.attacker === 1) repeatCompany.defenses++;
          if (f.at !== routed.at) repeatCompany.differentSite++;
        }
        byCompany.set(id, f);
        const captain = f.rows[1].team[0];
        const streak =
          previous?.captain === captain && f.day - previous.day < 7
            ? previous.streak + 1
            : 1;
        byGround.set(f.at, { captain, day: f.day, streak });
        if (streak >= 2) {
          repeatGround.losses++;
          if (f.attacker === 1) repeatGround.defenses++;
          if (streak >= 3) repeatGround.thirdLosses++;
        }
        repeatGround.worstChain = Math.max(repeatGround.worstChain, streak);
      }
    }
    const countermarch = [0, 1].map((side) => {
      const uses = fields.filter((f) => f.counter?.victor === 1 - side);
      return {
        uses: uses.length,
        wins: uses.filter((f) => f.won === (side === 0)).length,
      };
    });
    const survivors = fields.filter(
      (f) => f.hp?.slice(0, 4).some(Boolean) && f.hp.slice(4).some(Boolean),
    );
    const completed = rows.filter((w) => w.won !== "timeout");
    // The rival resolves unstaffed gate fights during its own move.
    // Count first gate wins only for the player, who sees every attempt.
    const encounters = rows.flatMap((w) => w.siegeTrace ?? []);
    const conquests = completed.filter(
      (w) => w.won === 0 && w.ending === "Conquest",
    );
    const firstWins = conquests.filter(
      (w) =>
        w.siegeTrace?.filter((q) => q.type === "gate" && q.attacker === 0)
          .length === 1,
    );
    const stands = encounters.filter((q) => q.type === "last");
    const recovered = rows.filter((w) => w.firstField === "lost");
    const builders = rows.filter((w) => w.strategy === "Builder");
    const worst = rows.reduce((a, b) =>
      a.fieldDefeats >= b.fieldDefeats ? a : b,
    );
    const routs = (worst.fields ?? []).filter((f) => !f.won);
    const bySite = new Map();
    for (const f of routs) {
      const days = bySite.get(f.at) ?? [];
      days.push(f.day);
      bySite.set(f.at, days);
    }
    const hotspot = [...bySite].sort((a, b) => b[1].length - a[1].length)[0];
    console.log(
      JSON.stringify({
        file,
        veteran,
        count: rows.length,
        finished: completed.length,
        median: median(completed.map((w) => w.day)),
        wins: rows.filter((w) => w.won === 0).length,
        earlyRivalCrowns: rows.filter(
          (w) => w.won === 1 && w.ending === "Coronation" && w.day < 40,
        ).length,
        charters: [0, 1].map((s) => rows.filter((w) => w.charters?.[s]).length),
        ...(encounters.length
          ? {
              siege: {
                playerConquests: conquests.length,
                firstAssaultWins: firstWins.length,
                firstAssaultStripped: firstWins.filter(
                  (w) => w.siegeTrace.at(-1).defense.gear < 8,
                ).length,
                lastStands: stands.length,
                beacons: stands.filter((q) => q.repulses === 0 && q.roads > 0)
                  .length,
                sappers: stands.filter(
                  (q) => q.repulses >= 2 && q.camp !== undefined,
                ).length,
                mostPlayerAssaults: Math.max(
                  ...rows.map((w) => w.sieges - w.defended),
                ),
              },
            }
          : {}),
        firstFieldLoss: recovered.length,
        recovered: recovered.filter((w) => w.won === 0).length,
        builders: builders.length,
        stoneTenDays: builders.filter((w) => w.stoneDays >= 10).length,
        fields: fields.length,
        ...(orders.length ? { forecasts } : {}),
        ...(fields.some((f) => f.hp)
          ? {
              bothStanding: survivors.length,
              playerDefenses: survivors.filter((f) => f.attacker === 1).length,
              defenderHeld: survivors.filter(
                (f) => f.won === (f.attacker === 1),
              ).length,
            }
          : {}),
        losses: losses.length,
        repeatGround,
        repeatCompany,
        countermarch,
        wingLosses: wings.length,
        outleveledWings: wings.filter((f) => {
          const [us, them] = f.rows.map((row) => sum(row.lv) / row.lv.length);
          return them - us >= 3;
        }).length,
        repeatWithinTwoDays: losses.filter(
          (f) => f.rows[0].recovery !== null && f.rows[0].recovery <= 2,
        ).length,
        drills: [0, 1].map((s) => sum(rows.map((w) => w.drills?.[s] ?? 0))),
        idle: sum(rows.map((w) => w.idle)),
        worst: [worst.seed, worst.strategy, worst.fieldDefeats],
        worstBreakdown: {
          attacking: routs.filter((f) => f.attacker === 0).length,
          wounded: routs.filter((f) => f.rows[0].hurt > 0).length,
          finalFortnight: routs.filter((f) => f.day > worst.day - 14).length,
          bothFullAt30: routs.filter((f) =>
            f.rows.every(
              (r) =>
                r.gear === 28 &&
                r.lv.length === 4 &&
                r.lv.every((lv) => lv === 30),
            ),
          ).length,
          hotspot: hotspot ? { site: hotspot[0], days: hotspot[1] } : null,
        },
      }),
    );
  }
}
