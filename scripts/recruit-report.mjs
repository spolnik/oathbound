// Local Ironhold simulation output only. No play saves are read here.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const files = process.argv.slice(2);
assert(files.length, "Provide a --trace-recruits JSONL file");
for (const file of files) {
  const bytes = readFileSync(file);
  const runs = bytes
    .toString(bytes[0] === 255 ? "utf16le" : "utf8")
    .trim()
    .split(/\r?\n/)
    .map((line) => JSON.parse(line));
  for (const w of runs) {
    assert(Array.isArray(w.recruits), "Use --trace-recruits");
    assert.equal(w.recruits.length, new Set(w.recruits.map((e) => e.id)).size);
    for (const entry of w.recruits) {
      assert(entry.joined > 0 && entry.joined <= w.day);
      assert(entry.battles >= entry.victories);
      assert(
        entry.battles
          ? entry.first >= entry.joined && entry.first <= w.day
          : entry.first === undefined,
      );
    }
  }
  for (const veteran of [false, true]) {
    const sample = runs.filter((w) => w.veteran === veteran);
    if (!sample.length) continue;
    for (const [rank, day] of [
      [3, 10],
      [4, 30],
    ]) {
      const eligible = sample.filter((w) => w.day >= day);
      const first = eligible.flatMap((w) =>
        w.recruits.filter((e) => e.rank >= rank && e.joined <= day).slice(0, 1),
      );
      console.log(
        JSON.stringify({
          file,
          veteran,
          day,
          rank,
          eligible: eligible.length,
          joined: first.length,
          foughtByDeadline: first.filter((e) => e.first <= day).length,
          foughtEventually: first.filter((e) => e.first !== undefined).length,
        }),
      );
    }
  }
  const all = runs.flatMap((w) => w.recruits);
  for (const origin of new Set(all.map((e) => e.origin))) {
    const entries = all.filter((e) => e.origin === origin);
    console.log(
      JSON.stringify({
        file,
        origin,
        joined: entries.length,
        fought: entries.filter((e) => e.battles).length,
      }),
    );
  }
}
