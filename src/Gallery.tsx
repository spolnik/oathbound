import { Showcase } from "./Showcase";
import { kit, describe } from "./abilities";
import { SkillBook } from "./SkillBook";
import { useState, useRef } from "react";
import { Check, LockKeyhole } from "lucide-react";
import {
  names,
  ranks,
  rarity,
  houses,
  house,
  roles,
  stages,
  enemies,
  code,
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
  "The Outlaw once carried dispatches through the March. He still knows every place a rider must slow down, and he keeps a tally of his ambushes on the inside of his bow.",
  "When the river froze, the Raider hauled his longboat ashore and turned its sail into a banner. His crew followed him inland, swinging the same axes they used to cut the ice.",
  "A Blackguard surrenders a name in exchange for an iron mask. On stormy nights the watchmen at Stonebridge hear the lost names rattling inside those empty suits of armor.",
  "The Dread King promised to guard the northern pass until his last soldier returned. The last soldier deserted. Centuries later, the king still walks the road with the fires of his ruined hall burning between his ribs.",
  "The last smith of Ironhold bargained with Ashwing for a single coal. When the forge went cold, the dragon came to collect every blade it had tempered.",
];

export function Gallery({
  save,
  inspect,
}: {
  save?: Save;
  inspect?: (id: number) => void;
}) {
  const [filter, setFilter] = useState(-1);
  const [selected, select] = useState(save?.team[0] ?? 0);
  const detail = useRef<HTMLElement>(null);
  const hostile = filter === -2;
  const opponents = names.flatMap((_, i) => (i >= ranks.length ? [i] : []));
  const ids = hostile
    ? opponents
    : ranks.flatMap((r, i) => (filter === -1 || filter === r ? [i] : []));
  const id = ids.includes(selected) ? selected : ids[0];
  const owned = !hostile && save?.roster.includes(id);
  const first = hostile
    ? stages.findIndex((_, stage) => enemies(stage).includes(id))
    : -1;
  const tone = (k: number) => (hostile ? "enemyRank" : "r" + ranks[k]);
  const label = (k: number) =>
    hostile ? (k >= 15 ? "Boss" : "Enemy") : rarity[ranks[k]];
  const [showSkills, setSkills] = useState(false);
  const skill = kit(id)[1];
  return (
    <main className="page codex">
      <small>
        {save
          ? "Recruited · " + save.roster.length + " / " + ranks.length
          : "Knights of the March"}
      </small>
      <h1>Knight gallery</h1>
      <div
        role="group"
        aria-label="Filter knights by rarity or show enemies"
        className="rarityFilters"
      >
        {["All knights", ...rarity].map((r, i) => (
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
        <button
          className="enemyRank"
          aria-pressed={hostile}
          onClick={() => setFilter(-2)}
        >
          Enemies <span>{opponents.length}</span>
        </button>
      </div>
      <div className="archive">
        <div
          className="gallery"
          aria-label={hostile ? "Campaign enemies" : "Knights"}
        >
          {ids.map((k) => {
            const recruited = save?.roster.includes(k);
            return (
              <button
                key={k}
                className={"card " + tone(k) + (id === k ? " selected" : "")}
                aria-pressed={id === k}
                aria-label={[
                  names[k],
                  label(k),
                  hostile || !save
                    ? roles[k]
                    : recruited
                      ? "Owned"
                      : "Unrecruited",
                ].join(" ")}
                onClick={() => {
                  select(k);
                  detail.current?.scrollIntoView({ block: "nearest" });
                }}
              >
                <Face id={k} />
                {hostile || !save ? null : recruited ? (
                  <Check size={19} />
                ) : (
                  <LockKeyhole className="lockedIcon" size={19} />
                )}
                <b>{names[k]}</b>
                <em>{label(k)}</em>
              </button>
            );
          })}
        </div>
        <article
          ref={detail}
          className={"panel biography " + tone(id)}
          aria-label="Knight history"
        >
          <Showcase id={id} />
          <div className="bioText">
            <div className="bioHeader">
              <div>
                <small>
                  {label(id)} ·{" "}
                  {id === 16
                    ? "Dragon hunts"
                    : hostile
                      ? "Campaign"
                      : houses[house[id]]}
                </small>
                <h2>{names[id]}</h2>
                <p>
                  {roles[id]}
                  {(hostile || save) && " · "}
                  {hostile
                    ? "Enemy only"
                    : !save
                      ? ""
                      : owned
                        ? "Owned"
                        : "Unrecruited"}
                </p>
              </div>
            </div>
            <div className="toolTabs">
              <button
                aria-pressed={!showSkills}
                onClick={() => setSkills(false)}
              >
                History
              </button>
              <button aria-pressed={showSkills} onClick={() => setSkills(true)}>
                Skills
              </button>
            </div>
            {showSkills ? (
              <SkillBook id={id} />
            ) : (
              <>
                <p className="story">{histories[id]}</p>
                <div className="bioSkill">
                  <h3>
                    <RoleBadge id={id} />
                    {skill.name}
                  </h3>
                  <p>
                    {describe(skill)} Cooldown · {skill.cooldown} turns.
                  </p>
                </div>
              </>
            )}
            {hostile ? (
              <p>
                First encounter ·{" "}
                {id === 16
                  ? "Dragon hunt 1"
                  : code(first) + " " + stages[first]}
              </p>
            ) : owned && inspect ? (
              <button className="primary" onClick={() => inspect(id)}>
                View in Knights
              </button>
            ) : (
              <p>
                {owned ? "In your collection." : "Available through summons."}
              </p>
            )}
          </div>
        </article>
      </div>
    </main>
  );
}
