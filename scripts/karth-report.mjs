// Pair every map on both difficulties and both endings, including timeouts.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const all = readFileSync(process.argv[2] ?? 0, "utf8")
  .replace(/^\uFEFF/, "")
  .trim()
  .split(/\r?\n/)
  .map((row) => JSON.parse(row));
const seeds = new Set(all.map((r) => r.seed));
function median(values) {
  if (!values.length) return null;
  const v = values.slice().sort((a, b) => a - b);
  return (v[Math.floor(v.length / 2)] + v[Math.floor((v.length - 1) / 2)]) / 2;
}
assert.equal(
  all.length,
  seeds.size * 4,
  "Need a pair of routes for both difficulties on every map",
);
const routes = all.some((r) => r.route === "Chorus")
  ? ["Chorus", "Ashes"]
  : ["Strike", "Breach"];
for (const veteran of [false, true])
  for (const route of routes) {
    const trials = all.filter(
      (r) => r.route === route && r.veteran === veteran,
    );
    assert.equal(trials.length, seeds.size);
    assert.equal(
      new Set(trials.map((r) => r.seed)).size,
      seeds.size,
      "Duplicate map",
    );
    for (const r of trials) {
      assert(Number.isSafeInteger(r.day) && r.day > 0);
      assert.equal(
        r.ending,
        r.winner === 0 ? route : r.winner === 1 ? "Defeat" : "Unresolved",
      );
      assert([0, 1, "timeout"].includes(r.winner));
    }
    const finished = trials.filter((r) => r.winner !== "timeout");
    const days = finished.map((r) => r.day);
    const by = (field, day) => trials.filter((r) => r[field] <= day).length;
    console.log(
      JSON.stringify({
        veteran,
        route,
        wars: trials.length,
        wins: trials.filter((r) => r.winner === 0).length,
        defeats: trials.filter((r) => r.winner === 1).length,
        timeouts: trials
          .filter((r) => r.winner === "timeout")
          .map((r) => r.seed),
        earlyWins: finished.filter((r) => r.winner === 0 && r.day < 35).length,
        medianDay: median(days),
        range: days.length ? [Math.min(...days), Math.max(...days)] : [],
        contact: median(trials.flatMap((r) => (r.contact ? [r.contact] : []))),
        epicBy10: by("epic", 10),
        legendaryBy30: by("legendary", 30),
        recruitsDeployed: median(trials.map((r) => r.deployed.length)),
        citadels: trials.filter((r) => r.citadel).length,
        twoCompanies: median(trials.map((r) => r.multipleCompanies)),
        travelOnly: median(trials.map((r) => r.travelOnly)),
        idle: trials.reduce((n, r) => n + r.idle, 0),
        worstFieldLosses: Math.max(...trials.map((r) => r.fieldDefeats)),
      }),
    );
  }
