import { Showcase } from "./Showcase";
import { kit, describe } from "./abilities";
import { SkillBook } from "./SkillBook";
import { faction, factions } from "./factions";
import { useState, useRef, useEffect } from "react";
import {
  Check,
  LockKeyhole,
  ChevronLeft,
  ChevronRight,
  Search,
  BookOpen,
  Swords,
  X,
  Crown,
} from "lucide-react";
import {
  names,
  elements,
  isSovereign,
  mages,
  wyvern,
  heroes,
  isHero,
  realmUnit,
  realmUnits,
  flamus,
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
  "Flamus carried a coal from Ironhold’s last forge through seven nights of sleet. At dawn on the eighth day he strung his bow and shot the coal over the walls. Every beacon in the March caught fire at once.",
  "Malrec the Veilbinder, a warlock of the black arts, once tended the wounded below the northern pass. When the king forbade him to spare the enemy, he stitched the shadows of both armies together. Now a single whispered oath closes a hundred wounds.",
  ...realmUnits.map((u) => u.story),
  "Veyr fed his heart to the furnace beneath the Tower. Each dawn the flames knit a little more of him back together. The wardens still hear his pulse in the bellows.",
  "Nivara brought the sea up the Tower in a silver cup. She froze the water in the locks behind her and has kept the tide suspended over the stairs ever since.",
  "Orren planted an acorn in the mortar of his cell. Its roots now hold the fortress together, raising walls of living stone wherever his allies stand.",
  "Zephyra once measured the distance between lightning and thunder for the royal fleet. At the top of the Tower she learned to steal the silence between them.",
  "The wardens hatch Vesperwings in pairs. One circles while the other strikes. Their venom turns the silver on a knight’s shield black long before the knight feels the sting.",
  "The Ice Queen sealed the cathedral doors on the night of her coronation. The choir still sings beneath the blue ice. Every third bell, the snow answers.",
  "The Lich Emperor collects a tithe from the living to pay his fallen sentries. Green fire burns in the old city wherever a debt remains.",
  "The last of the mountain smiths struck his hammer into the heart of a volcano. The Titan woke, and the forge has never cooled.",
];

// Each entry occupies a fixed spread, even when the index is filtered.
const chapters = factions.map((chapter, i) => ({
  ...chapter,
  crest: {
    backgroundPosition: (i % 3) * 50 + "% " + Math.floor(i / 3) * 100 + "%",
  },
  entries: names
    .map((_, k) => k)
    .filter((k) => faction(k) === chapter.id)
    .sort((a, b) => Number(isHero(b)) - Number(isHero(a))),
}));
const book = chapters.flatMap((c) => c.entries);
const label = (id: number) =>
  isHero(id)
    ? rarity[ranks[id]]
    : ranks[id] >= 0
      ? rarity[ranks[id]] + (ranks[id] === 5 ? " boss" : " enemy")
      : id >= 15
        ? "Boss"
        : "Enemy";
function encounter(id: number) {
  if (isSovereign(id))
    return ["Frozen Cathedral", "Necropolis", "Ancient Forge"][id - 65];
  if (mages.includes(id) || id === wyvern)
    return "Tower floor " + (id === wyvern ? 10 : 10 * (mages.indexOf(id) + 1));
  if (id === 16) return "Dragon hunt 1";
  const first = stages.findIndex((_, stage) => enemies(stage).includes(id));
  return code(first) + " " + stages[first];
}
type View = "all" | "knights" | "enemies";
export function Gallery({
  initialKnight,
  save,
  inspect,
}: {
  initialKnight?: number;
  save?: Save;
  inspect?: (id: number) => void;
}) {
  const preview = useRef<((index: number) => void) | null>(null);
  const [selected, select] = useState(initialKnight ?? save?.team[0] ?? 0);
  const [realm, setRealm] = useState(0);
  const [view, setView] = useState<View>("knights");
  const [rank, setRank] = useState(-1);
  const [query, search] = useState("");
  const [showSkills, setSkills] = useState(false);
  const [direction, turn] = useState(0);
  const text = query.trim().toLowerCase();
  const pool = book.filter(
    (k) =>
      (!realm || faction(k) === realm) && names[k].toLowerCase().includes(text),
  );
  const matching = (v: View) =>
    pool.filter((k) => v === "all" || isHero(k) === (v === "knights"));
  const entries = matching(view);
  const ids = entries.filter((k) => rank === -1 || ranks[k] === rank);
  const id = ids.includes(selected) ? selected : ids[0];
  const page = book.indexOf(id) * 2 + 1;
  const chapter = chapters.find((c) => c.id === faction(id ?? selected))!;
  const owned = save?.roster.includes(id);
  const skill = ids.length ? kit(id)[1] : null;
  const reading = useRef<HTMLDivElement>(null);

  function browse(next: number, scope: View) {
    setRealm(next);
    setRank(-1);
    search("");
    setView(scope);
    turn(0);
  }
  function openChapter(i: number) {
    const next = chapters[i];
    browse(next.id, "all");
    select(next.entries[0]);
    turn(i < chapters.indexOf(chapter) ? -1 : 1);
  }
  const continuous = realm !== 0 && view === "all" && !text && rank === -1;
  const sequence = continuous ? book : ids;
  function step(by: number) {
    if (sequence.length < 2) return;
    const target =
      sequence[(sequence.indexOf(id) + by + sequence.length) % sequence.length];
    if (continuous) setRealm(faction(target));
    turn(by);
    select(target);
  }
  useEffect(() => {
    reading.current?.scrollTo(0, 0);
    const card = document.getElementById("gallery-" + id);
    const list = card?.closest(".gallery");
    if (card && list) {
      const bounds = list.getBoundingClientRect(),
        box = card.getBoundingClientRect();
      list.scrollBy(
        Math.min(0, box.left - bounds.left - 3) +
          Math.max(0, box.right - bounds.right + 3),
        Math.min(0, box.top - bounds.top - 3) +
          Math.max(0, box.bottom - bounds.bottom + 3),
      );
    }
  }, [id, realm, view, rank]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector("dialog[open]") ||
        (e.target instanceof Element &&
          e.target.closest("input,select,textarea,canvas"))
      )
        return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        step(e.key === "ArrowRight" ? 1 : -1);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <main className="codex">
      <aside className="archive" aria-label="Character index">
        <div className="indexTitle">
          <h1>
            <BookOpen size={22} /> Gallery
          </h1>
          <span>
            {save
              ? save.roster.length + " / " + heroes.length + " owned"
              : book.length + " entries"}
          </span>
        </div>
        <div className="indexFind">
          <label>
            <Search size={16} />
            <input
              aria-label="Search gallery"
              placeholder={
                view === "all"
                  ? "Find a name"
                  : view === "knights"
                    ? "Find a knight"
                    : "Find an enemy"
              }
              type="search"
              value={query}
              onChange={(e) => {
                search(e.target.value);
                turn(0);
              }}
            />
          </label>
          <select
            aria-label="Filter by faction"
            value={realm}
            onChange={(e) => {
              const next = Number(e.target.value);
              browse(
                next,
                next === 2 || next === 6
                  ? "enemies"
                  : realm === 2 || realm === 6
                    ? "knights"
                    : view,
              );
            }}
          >
            <option value={0}>All factions</option>
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.full ?? c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="indexScope">
          {(["all", "knights", "enemies"] as const).map((v) => (
            <button
              key={v}
              disabled={v === "knights" && (realm === 2 || realm === 6)}
              aria-label={
                {
                  all: "All entries",
                  knights: "All knights",
                  enemies: "Enemies",
                }[v] +
                " " +
                matching(v).length
              }
              aria-pressed={view === v}
              onClick={() => {
                setView(v);
                setRank(-1);
                turn(0);
              }}
            >
              {v === "all" ? "All" : v === "knights" ? "Knights" : "Enemies"}{" "}
              <span>{matching(v).length}</span>
            </button>
          ))}
        </div>
        <div
          className="rarityFilters"
          role="group"
          aria-label="Filter by rarity"
        >
          {rarity.map((r, i) => {
            const count = entries.filter((k) => ranks[k] === i).length;
            return (
              <button
                key={r}
                aria-label={r + " " + count}
                className={"r" + i}
                aria-pressed={rank === i}
                disabled={!count && rank !== i}
                onClick={() => {
                  setRank(rank === i ? -1 : i);
                  turn(0);
                }}
              >
                {r} <span>{count}</span>
              </button>
            );
          })}
        </div>
        <div className="indexResults">
          <small>
            {ids.length} {ids.length === 1 ? "entry" : "entries"}
          </small>
          <button onClick={() => browse(0, "all")}>
            <X size={13} />
            Clear filters
          </button>
        </div>
        <div className="gallery" aria-label="Illustrated index">
          {chapters.map((c) => {
            const group = ids.filter((k) => faction(k) === c.id);
            return group.length ? (
              <section key={c.id}>
                <h3>
                  {c.numeral} · {c.full ?? c.name}
                </h3>
                {group.map((k) => {
                  const recruited = save?.roster.includes(k);
                  return (
                    <button
                      key={k}
                      id={"gallery-" + k}
                      className={
                        "card " +
                        (ranks[k] < 0 ? "enemyRank" : "r" + ranks[k]) +
                        (id === k ? " selected" : "")
                      }
                      aria-pressed={id === k}
                      aria-label={[
                        names[k],
                        label(k),
                        !isHero(k) || !save
                          ? roles[k]
                          : recruited
                            ? "Owned"
                            : "Unrecruited",
                      ].join(" ")}
                      onClick={() => {
                        turn(book.indexOf(k) < book.indexOf(id) ? -1 : 1);
                        select(k);
                      }}
                    >
                      <Face id={k} />
                      {!isHero(k) ? (
                        <Swords size={16} />
                      ) : !save ? null : recruited ? (
                        <Check size={16} />
                      ) : (
                        <LockKeyhole className="lockedIcon" size={16} />
                      )}
                      <b>{names[k]}</b>
                    </button>
                  );
                })}
              </section>
            ) : null;
          })}
        </div>
      </aside>
      <div className="chapters" role="group" aria-label="Faction chapters">
        {chapters.map((c, i) => (
          <button
            key={c.id}
            aria-label={"Chapter " + c.numeral + " · " + (c.full ?? c.name)}
            aria-current={c === chapter && !!ids.length ? "page" : undefined}
            onClick={() => openChapter(i)}
          >
            <i className="crest" style={c.crest} />
            <span>
              <small>Chapter {c.numeral}</small>
              {c.name}
            </span>
          </button>
        ))}
      </div>
      {skill ? (
        <article className="biography" aria-label="Knight history">
          <div className="plate">
            <Showcase
              id={id}
              gear={save?.gear.filter((g) => g.owner === id)}
              preview={preview}
            />
            <div className="gallerySteps">
              <button
                disabled={sequence.length < 2}
                onClick={() => step(-1)}
                aria-label="Previous character"
              >
                <ChevronLeft size={18} />
              </button>
              <span>
                Pages {page}–{page + 1} <em>of {book.length * 2}</em>
              </span>
              <button
                disabled={sequence.length < 2}
                onClick={() => step(1)}
                aria-label="Next character"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
          <div className="bioText">
            <div className="bioHeader" aria-live="polite">
              <div className="chapterMark">
                Chapter {chapter.numeral}{" "}
                <i className="crest" style={chapter.crest} />
                {chapter.name}
              </div>
              <h2>{names[id]}</h2>
              <small>
                {ranks[id] >= 4 && <Crown size={15} />} {label(id)} ·{" "}
                {(isSovereign(id)
                  ? "Dungeon"
                  : mages.includes(id)
                    ? elements[mages.indexOf(id)] + " · Tower"
                    : id === wyvern
                      ? "Tower"
                      : realmUnit(id)?.race) ??
                  (id === 16
                    ? "Dragon hunts"
                    : !isHero(id)
                      ? "Campaign"
                      : houses[house[id]])}
              </small>
              <p>
                <RoleBadge id={id} />
                {roles[id]}
                {!isHero(id)
                  ? " · Enemy only"
                  : !save
                    ? ""
                    : owned
                      ? " · Owned"
                      : " · Unrecruited"}
              </p>
            </div>
            <div className="folioTabs">
              <button
                aria-pressed={!showSkills}
                onClick={() => setSkills(false)}
              >
                <BookOpen size={16} />
                History
              </button>
              <button aria-pressed={showSkills} onClick={() => setSkills(true)}>
                <Swords size={16} />
                Skills
              </button>
            </div>
            <div className="reading" ref={reading} key={String(showSkills)}>
              {showSkills ? (
                <SkillBook
                  id={id}
                  preview={(index) => preview.current?.(index)}
                />
              ) : (
                <>
                  <p className="story">{histories[id]}</p>
                  <div className="bioSkill">
                    <h3>{skill.name}</h3>
                    <p>
                      {describe(skill)} Cooldown · {skill.cooldown} turns.
                    </p>
                  </div>
                </>
              )}
            </div>
            <footer>
              {!isHero(id) ? (
                <p>First encounter · {encounter(id)}</p>
              ) : owned && inspect ? (
                <button onClick={() => inspect(id)}>
                  View in Knights <ChevronRight size={15} />
                </button>
              ) : (
                <p>
                  {owned
                    ? "In your collection."
                    : id === flamus
                      ? "0.01% per summon · Guaranteed within 1,000 draws."
                      : "Available through summons."}
                </p>
              )}
            </footer>
          </div>
          {!!direction && (
            <div
              key={id}
              aria-hidden
              className={"leaf " + (direction < 0 ? "reverse" : "")}
            />
          )}
        </article>
      ) : (
        <section className="noEntry">
          <BookOpen size={42} />
          <h2>No matching entries</h2>
          <button className="secondary" onClick={() => browse(0, "all")}>
            Show all characters
          </button>
        </section>
      )}
    </main>
  );
}
