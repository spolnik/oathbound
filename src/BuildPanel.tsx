import { useState } from "react";
import { Gem, GitFork } from "lucide-react";
import {
  choose,
  combatKit,
  corrupt,
  forks,
  readBuild,
  schools,
  socket,
  socketLimit,
  stones,
} from "./builds";
import { names, roles, knightLevel, type Save } from "./game";
import { describe } from "./abilities";
import type { Update } from "./ui";
import "./builds.css";

export function BuildPanel({
  save: s,
  id,
  update,
}: {
  save: Save;
  id: number;
  update: Update;
}) {
  const [risk, setRisk] = useState(""),
    [outcome, result] = useState("");
  const b = readBuild(s),
    role = roles[id],
    tree = schools[role],
    path = b.paths[id],
    lv = knightLevel(s, id),
    list = combatKit(s, id);
  const worn = b.stones.filter((g) => g.owner === id);
  const open = worn.length < socketLimit(s, id);
  if (!tree) return null;
  return (
    <div className="buildTree">
      <small>
        {names[id]} · Level {lv} · {role}
      </small>
      <h3>
        <GitFork size={19} /> Specialization
      </h3>
      <div className="specRoots">
        {([0, 1] as const).map((n) => (
          <button
            key={n}
            aria-pressed={path?.root === n}
            onClick={() => update((t) => choose(t, id, n))}
          >
            <b>{tree[n * 3]}</b>
            {n ? "Skills +12% power" : "Basic +25% power"}
          </button>
        ))}
      </div>
      {path ? (
        <>
          <div className="specRoots fork">
            {([0, 1] as const).map((n) => (
              <button
                key={n}
                disabled={lv < 8}
                aria-pressed={path.fork === n}
                onClick={() => update((t) => choose(t, id, path.root, n))}
              >
                <b>{tree[path.root * 3 + 1 + n]}</b>
                {forks[role][path.root * 2 + n]}
              </button>
            ))}
          </div>
          <button
            className="clearSpec"
            onClick={() =>
              update((t) => {
                if (t.builds) delete t.builds.paths[id];
              })
            }
          >
            Reset specialization
          </button>
        </>
      ) : (
        <p>Pick one path. Switch freely between battles.</p>
      )}
      {lv < 8 && <p>Second branch unlocks at level 8.</p>}
      <h3>
        <Gem size={18} /> Skill gems · {worn.length}/{socketLimit(s, id)}
      </h3>
      {lv < 12 && <p>A second socket opens at level 12.</p>}
      {list.map((skill, i) => {
        const gem = worn.find((g) => g.skill === i),
          item = gem && stones[gem.kind];
        if (!i) return null;
        return (
          <div className="skillSlot" key={i}>
            <strong>
              {skill.name} · {skill.cooldown} turns
            </strong>
            <select
              aria-label={"Gem for " + skill.name}
              disabled={!gem && !open}
              value={gem?.key ?? ""}
              style={{ color: item?.[2] }}
              onChange={(e) => {
                const key = e.target.value;
                setRisk("");
                result("");
                update((t) => socket(t, id, i, key));
              }}
            >
              <option value="">
                {gem
                  ? "Unsocket gem"
                  : open
                    ? "Empty socket"
                    : "No open sockets"}
              </option>
              {b.stones.map((g) => (
                <option
                  key={g.key}
                  value={g.key}
                  disabled={g.owner !== undefined && g !== gem}
                >
                  {stones[g.kind][0]}
                  {g.taint && " · " + g.taint}
                  {g.owner !== undefined && g !== gem
                    ? " · " + names[g.owner]
                    : ""}
                </option>
              ))}
            </select>
            {item && (
              <p style={{ color: item[2] }}>
                {item[1]}
                {gem?.taint === "radiant"
                  ? " · +35% power"
                  : gem?.taint === "fractured"
                    ? " · −20% power"
                    : ""}
              </p>
            )}
            <p>{describe(skill)}</p>
            {gem &&
              gem.kind >= 3 &&
              !gem.taint &&
              (risk !== gem.key ? (
                <button
                  onClick={() => {
                    result("");
                    setRisk(gem.key);
                  }}
                >
                  Corrupt {item![0]} · 8 ore
                </button>
              ) : (
                <div className="corrupt">
                  <b>Permanent · {s.ore ?? 0} ore held</b>
                  <p>
                    45% Radiant (+35% power) · 35% Fractured (−20% power) · 20%
                    shattered (the gem is destroyed). Surviving gems can still
                    be moved.
                  </p>
                  <button
                    disabled={(s.ore ?? 0) < 8}
                    onClick={() => {
                      let name = "";
                      update((t) => {
                        name = corrupt(t, gem.key) ?? "";
                      });
                      result(item![0] + " · " + name);
                      setRisk("");
                    }}
                  >
                    Confirm corruption
                  </button>
                  <button onClick={() => setRisk("")}>Cancel</button>
                </div>
              ))}
          </div>
        );
      })}
      {outcome && <p role="status">{outcome}</p>}
      <details>
        <summary>Gem sources &amp; drop chances</summary>
        <p>
          Move gems freely by unsocketing them first. Only the four boss gems
          can be corrupted. Each has an 18% chance per win, guaranteed by the
          sixth victory against its boss.
        </p>
        {stones.map(([name, detail, color, boss], k) => (
          <p key={name}>
            <b style={{ color }}>
              {name} ·{" "}
              {boss
                ? boss + " · " + (6 - b.misses[k - 3]) + " wins left"
                : "Starter"}
            </b>
            {detail}
          </p>
        ))}
      </details>
    </div>
  );
}
