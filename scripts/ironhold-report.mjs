// Produce the roadmap comparison from two matching ironhold-balance runs.
// Windows PowerShell redirects native commands to UTF-16LE by default.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

function read(path, stories) {
  const bytes = readFileSync(path);
  const rows = bytes
    .toString(bytes[0] === 255 && bytes[1] === 254 ? "utf16le" : "utf8")
    .trim()
    .split(/\r?\n/)
    .map((line) => JSON.parse(line));
  const map = new Map();
  for (const row of rows) {
    const key = [row.seed, row.veteran, row.strategy].join("/");
    assert.equal(
      "districts" in row,
      stories,
      "Supply the ordinary run first and the --stories run second.",
    );
    assert(!map.has(key), "Duplicate trial " + key);
    assert(
      [0, 1, "timeout"].includes(row.won) && row.rallied && "firstField" in row,
      "Invalid or obsolete report " + key,
    );
    map.set(key, row);
  }
  for (const seed of new Set(rows.map((r) => r.seed))) {
    for (const veteran of [false, true])
      for (const opening of ["Builder", "Raider", "Diplomat", "Blockader"]) {
        assert(
          map.has([seed, veteran, opening].join("/")),
          "Incomplete trial for " + seed + " " + opening,
        );
      }
  }
  return map;
}

const [ordinary, regional] = process.argv.slice(2);
assert(
  ordinary && regional,
  "Usage: node scripts/ironhold-report.mjs basic.jsonl stories.jsonl",
);
const first = read(ordinary, false),
  second = read(regional, true);
assert.deepEqual(
  new Set(first.keys()),
  new Set(second.keys()),
  "Unpaired trials",
);
const columns = [first, second].flatMap((group) =>
  [false, true].map((v) => [...group.values()].filter((r) => r.veteran === v)),
);
const all = () => true;
const rate =
  (hit, eligible = all) =>
  (rows) => {
    const sample = rows.filter(eligible);
    return sample.length
      ? sample.filter(hit).length + " / " + sample.length
      : "—";
  };
const completed = (rows) => rows.filter((r) => r.won !== "timeout");
const span = (rows, key) => {
  const vals = rows.map((r) => r[key]).filter((n) => n != null);
  return vals.length ? Math.min(...vals) + "–" + Math.max(...vals) : "—";
};
const median = (rows) => {
  const days = completed(rows)
    .map((r) => r.day)
    .sort((a, b) => a - b);
  if (!days.length) return "—";
  return (
    (days[Math.floor(days.length / 2)] +
      days[Math.floor((days.length - 1) / 2)]) /
    2
  );
};
const sum = (rows, get) => rows.reduce((n, r) => n + get(r), 0);
const before = (key, max) => (r) => r[key] != null && r[key] <= max;
const victory = (r) => r.won === 0;
const reached = (r) => r.day >= 30;
const lost = (r) => r.firstField === "lost";
const count = (rows, test) => rows.filter(test).length;
const table = [
  ["Finished by day 90", rate((r) => r.won !== "timeout" && r.day <= 90)],
  ["Unresolved at simulation limit", rate((r) => r.won === "timeout")],
  ["Scripted player victories", rate(victory)],
  ["Median finishing day, completed wars", median],
  ["Earliest to latest finish", (rows) => span(completed(rows), "day")],
  ["First sighting or field encounter", (rows) => span(rows, "contact")],
  ["New Epic or higher recruited by day 10", rate(before("epic", 10))],
  ["New Epic or higher fielded by day 10", rate(before("fieldedEpic", 10))],
  [
    "New Legendary or higher recruited by day 30 among wars reaching day 30",
    rate(before("legend", 30), reached),
  ],
  [
    "New Legendary or higher fielded by day 30 among wars reaching day 30",
    rate(before("fieldedLegend", 30), reached),
  ],
  ["Second army commissioned", (rows) => span(rows, "second")],
  ["Reached a stone citadel", rate((r) => r.stone != null)],
  [
    "Builders with ten or more days at tier III",
    rate(
      (r) => r.stoneDays >= 10,
      (r) => r.strategy === "Builder",
    ),
  ],
  [
    "Conquest / coronation / surrender, either side",
    (rows) =>
      ["Conquest", "Coronation", "Surrender"]
        .map((e) => count(rows, (r) => r.ending === e))
        .join(" / "),
  ],
  [
    "Most player field defeats in one war",
    (rows) => Math.max(...rows.map((r) => r.fieldDefeats)),
  ],
  [
    "Wars with over twelve player field defeats",
    rate((r) => r.fieldDefeats > 12),
  ],
  [
    "Idle days / travel days, total",
    (rows) => sum(rows, (r) => r.idle) + " / " + sum(rows, (r) => r.travel),
  ],
  ["Wars with a dragon victory", rate((r) => r.dragonWon != null)],
  [
    "Consecutive losses at the same target",
    (rows) => sum(rows, (r) => r.repeatLosses),
  ],
  [
    "Later field victory after losing first field battle",
    rate((r) => r.fieldRecovery != null, lost),
  ],
  ["War won after losing first field battle", rate(victory, lost)],
  ["War won after appealing", rate(victory, (r) => r.appeals[0])],
  [
    "Player field victories with rally / rallies used in combat",
    (rows) =>
      sum(rows, (r) => r.ralliesWon[0]) +
      " / " +
      sum(rows, (r) => r.rallied[0]),
  ],
];
console.log(
  "| Observation | Normal | Veteran | Normal with stories | Veteran with stories |",
);
console.log("| --- | ---: | ---: | ---: | ---: |");
for (const [title, metric] of table)
  console.log("| " + title + " | " + columns.map(metric).join(" | ") + " |");

if ([...second.values()].some((r) => r.letters)) {
  const wars = [...second.values()];
  assert(
    wars.every((r) => r.letters),
    "Missing letters in some trials",
  );
  const counts = new Map();
  let total = 0,
    settled = 0,
    charges = 0,
    memories = 0,
    intercepts = 0;
  for (const w of wars) {
    for (const [id, a] of Object.entries(w.letters)) {
      const row = counts.get(id) ?? [0, 0, 0];
      row[0]++;
      counts.set(id, row);
      total++;
      if (a.choice !== undefined) {
        row[a.choice + 1]++;
        settled++;
      }
      charges += a.used ?? 0;
      if (a.intercepted) intercepts++;
      if (a.memory) memories++;
    }
  }
  console.log(
    "\nLetters collected | Delivered | Intercepted | Opening bonuses | Favours spent",
  );
  console.log("---: | ---: | ---: | ---: | ---:");
  console.log([total, settled, intercepts, memories, charges].join(" | "));
  console.log("\nStory key | Collected | Ending I | Ending II");
  console.log("--- | ---: | ---: | ---:");
  for (const [key, row] of [...counts].sort())
    console.log([key, ...row].join(" | "));
}
