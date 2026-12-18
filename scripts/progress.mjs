import { readFileSync } from "node:fs";
const plan = readFileSync(new URL("../ROADMAP.md", import.meta.url), "utf8");
const tasks = plan.match(/^- \[[ x]\] .+$/gm) ?? [];
const done = tasks.filter((t) => t.startsWith("- [x]")).length;
console.log(
  "Oathbound · " + done + " of " + tasks.length + " milestones complete",
);
for (const section of plan.split(/^## /m).slice(1)) {
  const [name, ...lines] = section.trim().split("\n");
  console.log("\n" + name);
  const entries = lines.filter((line) => line.startsWith("- ["));
  if (!entries.length) console.log("  —");
  for (const entry of entries)
    console.log(entry.replace(/\[([^\]]+)\]\(https:[^)]+\)/g, "$1"));
}
