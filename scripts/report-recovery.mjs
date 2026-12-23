// Summarize JSON lines from the six campaign trials with --trace-recovery.
// Count only the next field engagement for the same company, even if its
// captain or roster has changed. A win at another site is still a recovery.
import { readFileSync } from "node:fs";
const args = process.argv.slice(2);
if (!args.length) throw Error("Supply one or more campaign trace files");
const results = args.map((file) => {
  const wars = readFileSync(file, "utf8")
    .replace(/^\uFEFF/, "")
    .trim()
    .split(/\r?\n/)
    .map((line) => JSON.parse(line));
  if (wars.some((w) => !Array.isArray(w.clashes)))
    throw Error("Expected --trace-recovery on every trial in " + file);
  return { file, wars };
});
function summarize(wars, side) {
  const returns = [];
  let losses = 0,
    streak = 0,
    comebacks = 0,
    starts = 0;
  for (const war of wars) {
    const history = new Map();
    let consecutive = 0;
    if (war.clashes?.[0]?.winner === 1 - side) {
      starts++;
      if ((war.winner ?? war.won) === side) comebacks++;
    }
    for (const c of war.clashes ?? []) {
      const p = c.sides[side],
        previous = history.get(p.company);
      if (previous !== undefined)
        returns.push({ won: c.winner === side, day: c.day - previous, ...p });
      if (c.winner === side) {
        history.delete(p.company);
        consecutive = 0;
      } else {
        history.set(p.company, c.day);
        losses++;
        streak = Math.max(streak, ++consecutive);
      }
    }
  }
  function median(a) {
    if (!a.length) return null;
    a.sort((a, b) => a - b);
    const mid = Math.floor(a.length / 2);
    return a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2;
  }
  const records = wars.flatMap((war) => war.estates?.[side] ?? []);
  const fallen = records.flatMap((r) => r.fallen);
  const recaptured = fallen.filter((f) => f.retaken !== undefined);
  const complete = wars.every(
    (war) => !war.clashes.some((c) => c.winner !== side) || war.estates?.[side],
  );
  return {
    ...(complete && {
      land: {
        warsWithDefeat: records.length,
        warsWithLoss: records.filter((r) => r.fallen.length).length,
        lost: fallen.length,
        recovered: recaptured.length,
        medianDaysToRetake: median(recaptured.map((f) => f.retaken - f.lost)),
        stillLost: fallen.length - recaptured.length,
      },
    }),
    losses,
    next: returns.length,
    thin: returns.filter((p) => p.worn < 8).length,
    paid: returns.filter((p) => p.rearmed).length,
    won: returns.filter((p) => p.won).length,
    days: median(returns.map((p) => p.day)),
    streak,
    comebacks,
    starts,
  };
}
for (const { file, wars } of [
  ...results,
  { file: "All", wars: results.flatMap((r) => r.wars) },
]) {
  const winner = (id) => wars.filter((w) => (w.winner ?? w.won) === id).length;
  console.log(
    JSON.stringify({
      file,
      wars: wars.length,
      west: winner(0),
      rival: winner(1),
      westRecovery: summarize(wars, 0),
      rivalRecovery: summarize(wars, 1),
    }),
  );
}
