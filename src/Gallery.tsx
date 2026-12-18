import { Showcase } from "./Showcase";
import { useState, useRef } from "react";
import { Check, LockKeyhole } from "lucide-react";
import {
  names,
  ranks,
  rarity,
  houses,
  house,
  skills,
  roles,
  type Save,
} from "./game";
import { Face, RoleBadge } from "./ui";
import "./gallery.css";

const histories = [
  "Aldric held Stonebridge with six spearmen while the last carts crossed. When the king offered him land, he asked for the bridge tolls instead. They still pay the widows of those six men.",
  "Rowan learned to shoot in the royal deer park, where a poacher caught her stealing arrows. Years later, when the crown ordered Blackwood burned, she used his secret trails to lead three villages to safety.",
  "Gareth once hunted the wolves of the northern passes for a bounty. The winter he found his brother’s company frozen at a false milestone, he took up his axe and went looking for the men who moved it.",
  "Elara spent the siege of Highcastle tending the wounded in an abandoned bell tower. At sunrise she rang the bell once for every survivor. By the seventh morning, both armies knew when to bring their stretchers.",
  "Finn delivered letters between the watchtowers before he was old enough to draw a war bow. He earned his spurs at Watch Hill by sending a warning across the flooded valley tied to a single arrow.",
  "Osric carries a round shield carved from the door of his old hall. Each winter he adds a name to its rim, remembering another companion who stood beside him when the roof came down.",
  "Imani trained as a goldsmith until a fever emptied the workshops of Dawnwatch. She melted her first commission into a dozen little bells, one for each sickroom. She still answers the faintest chime.",
  "Corvin wore the black helm as executioner of Ironhold. The night he was ordered to behead a child king, he split the scaffold with his axe and carried the boy out through the crowd.",
  "Darius rose from the ranks of the palace guard after the siege of Lion’s Gate. He still stands the first watch with every new recruit, a practice his fellow commanders have never quite understood.",
  "Isolde won the archery contest at Briar Hold wearing a stablehand’s coat. Her father recognized her by the way she tied her bowstring. He handed her the prize and the keys to the eastern watchtower.",
  "Edric was crowned in a roadside chapel after his elder brothers fell at Icefall. His first decree opened the royal granaries. His second put him at the head of the convoy bound for the pass.",
  "The name Seraph appears in the rolls of Dawnwatch a century before the present knight took the oath. At every succession, the old bearer passes on the winged helm and a book of promises still to keep.",
];

export function Gallery({
  save,
  inspect,
}: {
  save: Save;
  inspect: (id: number) => void;
}) {
  const [filter, setFilter] = useState(-1);
  const [selected, select] = useState(save.team[0]);
  const detail = useRef<HTMLElement>(null);
  const ids = ranks.flatMap((r, i) =>
    filter === -1 || filter === r ? [i] : [],
  );
  const id = ids.includes(selected) ? selected : ids[0];
  const owned = save.roster.includes(id);
  const [skill, info] = skills[roles[id]];
  return (
    <main className="page codex">
      <small>
        Recruited · {save.roster.length} / {ranks.length}
      </small>
      <h1>Knight gallery</h1>
      <div role="group" aria-label="Filter by rarity" className="rarityFilters">
        {["All", ...rarity].map((r, i) => (
          <button
            key={r}
            className={"r" + (i - 1)}
            aria-pressed={filter === i - 1}
            onClick={() => setFilter(i - 1)}
          >
            {r}{" "}
            <span>
              {i === 0 ? ranks.length : ranks.filter((n) => n === i - 1).length}
            </span>
          </button>
        ))}
      </div>
      <div className="archive">
        <div className="gallery" aria-label="All knights">
          {ids.map((k) => {
            const recruited = save.roster.includes(k);
            return (
              <button
                key={k}
                className={"card r" + ranks[k] + (id === k ? " selected" : "")}
                aria-pressed={id === k}
                aria-label={[
                  names[k],
                  rarity[ranks[k]],
                  recruited ? "Owned" : "Unrecruited",
                ].join(" ")}
                onClick={() => {
                  select(k);
                  detail.current?.scrollIntoView({ block: "nearest" });
                }}
              >
                <Face id={k} />
                {recruited ? (
                  <Check size={19} />
                ) : (
                  <LockKeyhole className="lockedIcon" size={19} />
                )}
                <b>{names[k]}</b>
                <em>{rarity[ranks[k]]}</em>
              </button>
            );
          })}
        </div>
        <article
          ref={detail}
          className={"panel biography r" + ranks[id]}
          aria-label="Knight history"
        >
          <Showcase id={id} />
          <div className="bioText">
            <div className="bioHeader">
              <div>
                <small>
                  {rarity[ranks[id]]} · {houses[house[id]]}
                </small>
                <h2>{names[id]}</h2>
                <p>
                  {roles[id]} · {owned ? "Owned" : "Unrecruited"}
                </p>
              </div>
            </div>
            <p className="story">{histories[id]}</p>
            <div className="bioSkill">
              <h3>
                <RoleBadge id={id} />
                {skill}
              </h3>
              <p>{info} Every 3 rounds.</p>
            </div>
            {owned ? (
              <button className="primary" onClick={() => inspect(id)}>
                View in Knights
              </button>
            ) : (
              <p>Available through summons.</p>
            )}
          </div>
        </article>
      </div>
    </main>
  );
}
