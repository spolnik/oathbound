import { useRef, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronRight,
  Flag,
  Hourglass,
  MapPin,
  X,
} from "lucide-react";
import { EquipmentArt, GearArt } from "../ui";
import {
  slots,
  weaponFor,
  weaponSlot,
  weaponNames,
  rarity,
  sets,
} from "../game";
import { inscriptions } from "./treasure";
import type { World } from "./world";
import {
  episodes,
  held,
  quality,
  stories,
  destination,
  regionName,
  seatOfStory,
  lead,
  resolveStory,
  errandEnds,
  optionsFor,
  localService,
  type Story,
} from "./valleys";
import { knownLetters, letters, addresses } from "./letters";
import { LetterSeal, outcome, letterArt, RoyalMail } from "./LetterPage";
import { scene } from "./Epilogue";
import "./valleyBook.css";
import "./letters.css";

type Props = {
  w: World;
  locate: (id: number) => void;
  edit: (change: (next: World) => void) => void;
  reading?: (open: boolean) => void;
};
export { RegionEnding } from "./Epilogue";
const numerals = ["I", "II", "III"];
function summary(w: World, e: Story) {
  const a = w.regions?.[e.key],
    site = seatOfStory(w, e),
    town = w.map[site];
  const control = held(town, w.day);
  const waiting = a && a.second === undefined;
  const at = destination(w, e);
  const title = w.map[at].name;
  const task =
    a?.close === "gear"
      ? "Heirloom claimed"
      : !control
        ? (a ? "Reclaim " : "Secure ") + town.name
        : a?.close
          ? e.service[0]
          : !a
            ? "Meet " + e.voice.split(" · ")[0]
            : waiting
              ? "Reach " + title
              : a.second !== "lost" && a.answered === w.day
                ? "Reply at dawn"
                : "Decide the ending";
  const stage = !a ? 0 : waiting ? 1 : 2;
  const text = !a
    ? e.opening
    : a.second === undefined
      ? e.reply[a.first]
      : a.second === "lost"
        ? e.late
        : e.ending[a.second];
  const until = waiting ? errandEnds(a) : undefined;
  return { a, site, control, at, title, task, stage, text, until };
}

export function RegionalTale({
  w,
  e,
  edit,
  locate,
  reading,
  compact = false,
}: Props & { e: Story; compact?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { a, site, control, at, title, task, stage, text, until } = summary(
    w,
    e,
  );
  const choices = optionsFor(w, e);
  const ready = choices.some((c) => !c.reason);
  const hint = lead(w, e);
  const prize = w.sides[0].save.gear.find((g) => g.id === a?.itemId);
  const weapon = weaponFor(w.sides[0].save.team[0]);
  const top = quality(e, {
    opened: w.day,
    first: a?.first ?? 0,
    second: a?.second ?? 0,
  });
  const piece =
    top.slot === weaponSlot && weapon ? weaponNames[weapon] : slots[top.slot];
  const navigate = () => {
    ref.current?.close();
    locate(at);
  };
  return (
    <>
      <button
        className={"storySeal" + (compact ? " nearby" : "")}
        data-active={ready}
        onClick={() => {
          reading?.(true);
          ref.current?.showModal();
        }}
      >
        <span className="valleyScene" style={scene(e)} />
        <span className="sealCaption">
          <small>
            {regionName(w, e)} ·{" "}
            {a?.close ? "Epilogue" : numerals[stage] + " / III"}
          </small>
          <strong>{e.title}</strong>
          <span>
            {task}
            {until !== undefined && " · By day " + until}
          </span>
        </span>
        {a?.close ? <Check /> : <ChevronRight />}
      </button>
      <dialog
        ref={ref}
        className="valleyPage"
        aria-label={e.title}
        onClose={() => {
          reading?.(false);
          if (ref.current) ref.current.scrollTop = 0;
        }}
      >
        <button
          className="shutBook"
          aria-label="Close story"
          onClick={() => ref.current?.close()}
        >
          <X />
        </button>
        <div className="valleyScene" style={scene(e)} />
        <div className="pageText" key={stage + "-" + a?.close}>
          <small>
            {regionName(w, e)} ·{" "}
            {a?.close ? "Epilogue" : "Chapter " + numerals[stage] + " of III"}
          </small>
          <h2>{e.title}</h2>
          <b>{e.voice}</b>
          <p>{text}</p>
          {!a && hint && <p className="echo">{hint}</p>}
          {a?.second === "lost" && !a.close && (
            <p className="echo">
              Darius gained 180 gold. You can still rebuild or claim the
              heirloom.
            </p>
          )}
          {a?.award ? (
            <div className="localPrize">
              {prize ? <GearArt g={prize} /> : <Check />}
              <strong>
                {a.award} · {e.title}
              </strong>
              <span>
                {prize ? "Available in Knights" : "No longer in your armory"}
              </span>
            </div>
          ) : (
            <>
              <button className="valleyTarget" onClick={navigate}>
                <MapPin size={16} /> {title} · Show on map
              </button>
              {!control ? (
                <p className="echo">
                  {task} to {a?.close ? "restore local service" : "continue"}.{" "}
                  {until !== undefined &&
                    "Then send a company to " +
                      w.map[e.errand].name +
                      " by day " +
                      until +
                      "."}
                </p>
              ) : stage === 0 ? (
                <p className="echo">
                  Next, ride to {w.map[e.errand].name} within six days. Miss the
                  deadline and Darius gains 180 gold in spoils.
                </p>
              ) : stage === 1 ? (
                <p className="echo">
                  <Hourglass size={14} /> By day {until} ·{" "}
                  {choices.length
                    ? "Your company has arrived."
                    : "Bring the active company to " +
                      title +
                      " and clear its guards."}{" "}
                  Darius gains 180 gold if you miss the deadline.
                </p>
              ) : a?.close === "service" ? (
                <p className="echo">
                  <Flag size={14} />{" "}
                  {localService(w, e.key) ? "In service" : "Occupied"} ·{" "}
                  {e.service[1]}
                </p>
              ) : !choices.length ? (
                <p className="echo">
                  A reply will arrive at dawn in {w.map[site].name}.
                </p>
              ) : (
                <p className="echo">
                  Keep a service while you hold {w.map[site].name}, or take the
                  inscribed heirloom for your army.
                </p>
              )}
              {stage < 2 && choices.length > 0 && (
                <div className="valleyTerms">
                  <EquipmentArt slot={top.slot} weapon={weapon} />
                  <span>
                    <strong>
                      Up to {rarity[top.rank]} {sets[top.set]} {piece} ·{" "}
                      {top.tier}★
                    </strong>
                    {inscriptions[top.glyph][0]} · {top.value}%{" "}
                    {inscriptions[top.glyph][3]}
                  </span>
                </div>
              )}
              <div className="storyOptions">
                {choices.map((c) =>
                  c.order === "visit" && c.reason ? (
                    <div key={c.order} className="serviceState">
                      {c.reason}
                    </div>
                  ) : (
                    <button
                      key={c.order}
                      disabled={!!c.reason}
                      onClick={() => {
                        edit((next) => {
                          resolveStory(next, e.key, c.order);
                        });
                        ref.current?.scrollTo(0, 0);
                      }}
                    >
                      {c.order === "gear" && (
                        <EquipmentArt slot={top.slot} weapon={weapon} />
                      )}
                      <strong>{c.label}</strong>
                      {c.order !== "visit" && (
                        <span>
                          {c.detail}
                          {(c.order === "invest" || c.order === "help") &&
                            " · +1★ on heirloom"}
                        </span>
                      )}
                      {c.reason && <em>{c.reason}</em>}
                    </button>
                  ),
                )}
              </div>
            </>
          )}
          {a && (
            <details className="pastChoices">
              <summary>Earlier choices</summary>
              <p>
                Day {a.opened} · {e.first[a.first][0]}
              </p>
              {a.second !== undefined && (
                <p>
                  Day {a.answered} ·{" "}
                  {a.second === "lost"
                    ? "Missed the rendezvous"
                    : e.second[a.second][0]}
                </p>
              )}
            </details>
          )}
        </div>
      </dialog>
    </>
  );
}
export function AtEstate(props: Props & { selected: number }) {
  const { w, selected } = props;
  const e = stories(w).find(
    (e) =>
      seatOfStory(w, e) === selected ||
      destination(w, e) === selected ||
      (e.errand === selected && w.regions?.[e.key]?.answered === w.day),
  );
  const mail = knownLetters(w).filter((letter) => {
    const a = w.letters?.[letter.id];
    return (
      letter.from === selected ||
      addresses(w, letter).includes(selected) ||
      (a?.choice !== undefined &&
        letter.paths[a.choice].at === selected &&
        a.delivered === w.day)
    );
  });
  return (
    <>
      {mail.map((letter) => (
        <LetterSeal key={letter.id} {...props} e={letter} compact />
      ))}
      {e && <RegionalTale {...props} e={e} compact />}
    </>
  );
}

export function RegionBook(props: Props) {
  const { w } = props;
  const [chapter, choose] = useState("all");
  // Keep the active chapter mounted until its ending has been read.
  const [reading, keep] = useState("");
  if (!w.road) return null;
  const known = stories(w),
    mail = knownLetters(w);
  const completed = mail.filter((l) => w.letters?.[l.id]?.choice !== undefined);
  const count =
    known.filter((e) => w.regions?.[e.key]?.close).length + completed.length;
  const active = mail.filter(
    (e) => w.letters?.[e.id] && w.letters[e.id]?.choice === undefined,
  );
  const favours = completed.flatMap((e) => {
    const a = w.letters![e.id]!;
    const g = e.paths[a.choice!].reward;
    return g.kind === "orders" && (a.used ?? 0) < g.charges ? [{ e, a }] : [];
  });
  const chapters = episodes.filter(
    (e) =>
      chapter === "all" ||
      chapter === e.key ||
      (chapter === "active" &&
        (reading === e.key ||
          (w.regions?.[e.key] && !w.regions[e.key]?.close) ||
          active.some((l) => l.district === e.key))),
  );
  return (
    <section className="regionBook">
      <header className="letterHeader">
        <h2>
          <BookOpen /> Tales of Ironhold
        </h2>
        <select
          value={chapter}
          aria-label="Story districts"
          onChange={(ev) => choose(ev.target.value)}
        >
          <option value="all">All districts</option>
          <option value="active">With active stories</option>
          {episodes.map((e) => (
            <option key={e.key} value={e.key}>
              {regionName(w, e)}
            </option>
          ))}
        </select>
      </header>
      <p>
        {count} {count === 1 ? "story" : "stories"} settled out of{" "}
        {episodes.length + letters.length} · {active.length}{" "}
        {active.length === 1 ? "letter" : "letters"} carried
      </p>
      <RoyalMail {...props} />
      {favours.length > 0 && (
        <details className="postFavours">
          <summary>Battle favours · {favours.length} in reserve</summary>
          {favours.map(({ e, a }) => (
            <p key={e.id}>
              <b>{e.title}</b> · {outcome(e, a)}
            </p>
          ))}
        </details>
      )}
      {!chapters.length && (
        <p>
          No open stories. Choose a district to find a letter or a local
          commission.
        </p>
      )}
      <div className="taleChapters">
        {chapters.map((e) => {
          const pair = letters.filter((l) => l.district === e.key);
          const visible = (open: boolean) => keep(open ? e.key : "");
          const settled =
            Number(!!w.regions?.[e.key]?.close) +
            pair.filter((l) => completed.includes(l)).length;
          return (
            <section
              className="taleChapter"
              key={e.key}
              aria-label={regionName(w, e)}
            >
              <h3>
                {regionName(w, e)}
                <small>{settled} / 3</small>
              </h3>
              {known.includes(e) ? (
                <RegionalTale key={e.key} e={e} {...props} reading={visible} />
              ) : (
                <div className="unwritten">
                  <span className="valleyScene" style={scene(e)} />
                  <div>
                    <small>Rumour</small>Seek the{" "}
                    {e.voice.split(" · ")[1].toLowerCase()}
                  </div>
                </div>
              )}
              {pair.map((l) =>
                mail.includes(l) ? (
                  <LetterSeal key={l.id} e={l} {...props} reading={visible} />
                ) : (
                  <div key={l.id} className="unwritten">
                    <span className="valleyScene" style={letterArt(l)} />
                    <div>
                      <small>Unopened letter</small>
                      {l.hint}
                    </div>
                  </div>
                ),
              )}
            </section>
          );
        })}
      </div>
    </section>
  );
}
