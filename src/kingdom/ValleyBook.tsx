import { useRef } from "react";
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
import "./valleyBook.css";

type Props = {
  w: World;
  locate: (id: number) => void;
  edit: (change: (next: World) => void) => void;
};
function scene(e: Story) {
  const i = episodes.indexOf(e);
  return {
    backgroundPosition:
      (i % 2 ? "100%" : "0") + " " + (Math.floor(i / 2) * 100) / 3 + "%",
  };
}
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
        onClick={() => ref.current?.showModal()}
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
  return e ? <RegionalTale {...props} e={e} compact /> : null;
}
export function RegionBook(props: Props) {
  const w = props.w;
  if (!w.road) return null;
  const known = stories(w);
  const count = known.filter((e) => w.regions?.[e.key]?.close).length;
  return (
    <section className="regionBook">
      <h2>
        <BookOpen /> Tales of Ironhold
      </h2>
      <p>
        Eight districts · {count} {count === 1 ? "story" : "stories"} settled. A
        local service lasts while you hold its home.
      </p>
      <div>
        {episodes.map((e) =>
          known.includes(e) ? (
            <RegionalTale key={e.key} e={e} {...props} />
          ) : (
            <div key={e.key} className="unwritten">
              <Flag size={16} />
              {regionName(w, e)} · Explore to discover
            </div>
          ),
        )}
      </div>
    </section>
  );
}
export function RegionEnding({ w }: { w: World }) {
  const resolved = stories(w).filter((e) => w.regions?.[e.key]?.close);
  if (!resolved.length) return null;
  return (
    <details className="pastChoices districtEnding">
      <summary>Tales of Ironhold · {resolved.length} of 8 settled</summary>
      {resolved.map((e) => (
        <p key={e.key}>
          <b>{regionName(w, e)} · </b>
          {w.regions![e.key]!.award ??
            e.service[0] +
              (localService(w, e.key)
                ? " survived the war"
                : " fell to the enemy")}
        </p>
      ))}
    </details>
  );
}
