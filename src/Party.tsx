import { useState } from "react";
import { X, ArrowLeftRight } from "lucide-react";
import { names, roles, skills, ranks, attributes, type Save } from "./game";
import { Face } from "./ui";

export function Party({
  save,
  initial,
  close,
  apply,
}: {
  save: Save;
  initial: number;
  close: () => void;
  apply: (ids: number[]) => void;
}) {
  const [team, setTeam] = useState(save.team);
  const [slot, choose] = useState(initial);
  const reserves = save.roster.filter((id) => !team.includes(id));
  function swap(id: number) {
    const next = team.slice();
    next[slot] = id;
    setTeam(next);
  }
  return (
    <div
      className="veil"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <section
        className="panel detail picker"
        role="dialog"
        aria-modal="true"
        aria-label="Choose party"
      >
        <div className="between">
          <h2>Choose party</h2>
          <button aria-label="Cancel" onClick={close}>
            <X />
          </button>
        </div>
        <p>
          Select a knight in your party, then choose a reserve to take their
          place.
        </p>
        <div className="formation">
          {team.map((id, i) => (
            <button
              key={i}
              autoFocus={initial === i}
              className={"card r" + ranks[id] + (slot === i ? " selected" : "")}
              aria-label={"Select " + names[id]}
              aria-pressed={i === slot}
              onClick={() => choose(i)}
            >
              <Face id={id} save={save} />
              <b>{names[id]}</b>
              <em>{roles[id]}</em>
            </button>
          ))}
        </div>
        <h3 aria-live="polite">
          <ArrowLeftRight size={17} /> Replace {names[team[slot]]}
        </h3>
        <div className="reserves">
          {reserves.map((id) => {
            const { hp, atk, def } = attributes(save, id);
            return (
              <button
                key={id}
                className={"reserve r" + ranks[id]}
                onClick={() => swap(id)}
              >
                <Face id={id} save={save} />
                <span>
                  <b>{names[id]}</b> · {roles[id]}
                  <em>{skills[roles[id]][0]}</em>
                  <em>
                    {hp} HP · {atk} ATK · {def} DEF
                  </em>
                </span>
              </button>
            );
          })}
        </div>
        <div className="pickerActions">
          <button className="secondary" onClick={close}>
            Cancel
          </button>
          <button className="primary" onClick={() => apply(team)}>
            Save party
          </button>
        </div>
      </section>
    </div>
  );
}
