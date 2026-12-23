// Observe both sides before spoils change ownership. Keep the stats out
// of the world itself and never call a combat or map random generator.
const trace = process.argv.includes("--trace-recovery");
export const recoveryTrace = () => (trace ? { clashes: [] } : {});
export function recordClash(stats, w, q, fight) {
  if (!trace || q.type !== "field") return;
  stats.clashes.push({
    day: w.day,
    at: q.at,
    attacker: q.attacker,
    winner: fight.won ? 0 : 1,
    sides: w.sides.slice(0, 2).map((p) => {
      const company = p.command ?? 0;
      const r = p.retreats?.[company]?.lost ?? p.fieldLosses?.[company];
      const squad = p.save.team;
      const worn = p.save.gear.filter((g) => squad.includes(g.owner));
      return {
        company,
        squad: [...squad],
        worn: worn.length,
        wounded: squad.filter((id) => p.hurt[id] > w.day).length,
        gold: p.save.gold,
        ore: p.save.ore ?? 0,
        rearmed: r?.rearmed,
      };
    }),
  });
}

// Snapshot immediately before the first defeat, then after each resolved order.
// Only count the first fall of each holding owned at defeat within seven dawns.
// A missing retake means still lost at the last observation, never zero days.
export function recordEstateChanges(stats, w, production) {
  if (!trace || !stats.clashes.length) return;
  stats.estates ??= [null, null];
  for (const side of [0, 1]) {
    if (!stats.estates[side]) {
      const loss = stats.clashes.find((c) => c.winner !== side);
      if (!loss) continue;
      stats.estates[side] = {
        day: loss.day,
        held: w.map.flatMap((v, i) =>
          production[v.kind] && v.owner === side ? [i] : [],
        ),
        fallen: [],
      };
    }
    const { day, held, fallen } = stats.estates[side];
    for (const at of held) {
      const v = w.map[at];
      const event = fallen.find((e) => e.at === at);
      // A rival march can advance to the next dawn before returning control.
      // Use the actual capture date from the banner in that case.
      const changed = v.owner === 1 ? (v.lostOn ?? w.day) : w.day;
      if (event) {
        if (v.owner === side) event.retaken ??= changed;
      } else if (changed <= day + 7 && v.owner !== side) {
        fallen.push({ at, kind: v.kind, lost: changed });
      }
    }
  }
}
