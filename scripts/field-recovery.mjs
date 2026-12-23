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
