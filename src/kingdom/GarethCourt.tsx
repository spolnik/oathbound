import { useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  Flag,
  MapPin,
  Snowflake,
  Swords,
  Caravan,
} from "lucide-react";
import { weaponNames } from "../game";
import { Face } from "../ui";
import { Narrator } from "./Narrator";
import { CouncilSpeaker } from "./RowanCourt";
import {
  blockedTrail,
  decideTrail,
  garethTarget,
  lastNight,
  ropeTeams,
  tracks,
} from "./gareth";
import { garethLines } from "./garethLines";
import type { World } from "./world";
import "./gareth.css";

type Scene = keyof typeof garethLines;
const stages: Partial<Record<Scene, string>> = {
  trace: "Inspect the stone",
  fork: "Choose a trail",
  warn: "Warn the sleds",
  hunt: "Catch the toll keeper",
};
export function GarethNotice({
  w,
  open,
  trial,
}: {
  w: World;
  open: () => void;
  trial: boolean;
}) {
  const scene = w.milestone?.state ?? "petition",
    at = garethTarget(w);
  return (
    <button className="oakNotice wolfNotice" onClick={open}>
      <Face id={2} />
      <span>
        Gareth · {stages[scene] ?? garethLines[scene][0]}
        <small>
          {trial ? "Rehearsal · Unsaved · " : ""}
          {at !== undefined
            ? w.map[at].name + " · By day " + lastNight(w)
            : scene === "petition"
              ? "A white flag from Winter Throne"
              : scene === "fork"
                ? "By day " + lastNight(w)
                : "Replay council"}
        </small>
      </span>
      <ArrowRight size={16} />
    </button>
  );
}

export function GarethCourt({
  w,
  apply,
  close,
  locate,
  exit,
}: {
  w: World;
  apply: (fn: (draft: World) => void) => void;
  close: () => void;
  locate: (at: number) => void;
  exit?: () => void;
}) {
  const [replay, setReplay] = useState<Scene>();
  const m = w.milestone,
    current = m?.state ?? "petition",
    page = replay ?? current;
  const [title, quote, passage] = garethLines[page];
  const at = garethTarget(w),
    blocked = !m ? blockedTrail(w) : undefined;
  const pages: Scene[] = [];
  if (m) {
    pages.push("petition");
    if (current !== "trace") pages.push("trace");
    if (m.route) pages.push("fork", m.route);
  }
  function act(choice: keyof typeof tracks) {
    apply((next) => decideTrail(next, choice));
  }
  const ending = m?.weapon
    ? "4★ Epic Glacier " + weaponNames[m.weapon] + " added to the armory."
    : current === "safe"
      ? ropeTeams(w) +
        " of 2 free pass openings left. Choose a closed pass on the map."
      : "The search has ended. Both roads are quiet.";
  return (
    <main className="oakCourt wolfCourt" aria-label="Gareth’s council">
      <div className="oakFrame">
        <CouncilSpeaker id={2} gear={w.sides[1].save.gear} />
        <section className="oakCopy">
          <div className="oakTop">
            <span>
              <Snowflake size={16} />
              {exit ? "Rehearsal" : "Frozen Pass"} · Day {w.day}
            </span>
            {exit && <button onClick={exit}>Exit trial</button>}
            <button onClick={close}>Back to map</button>
          </div>
          <h1>{title}</h1>
          <div className="oakName">
            Gareth
            <Narrator key={page} speaker={2} passages={[quote, passage]} />
          </div>
          <blockquote>“{quote}”</blockquote>
          <p className="oakNarration">{passage}</p>
          <div className="oakActions">
            {replay ? (
              <button onClick={() => setReplay(undefined)}>
                <b>
                  <ChevronLeft size={16} />
                  Back to council
                </b>
              </button>
            ) : !m ? (
              blocked !== undefined ? (
                <button onClick={() => locate(blocked)}>
                  <b>Scout {w.map[blocked].name}</b>
                  <span>
                    Clear the occupied road before closing the border.
                  </span>
                </button>
              ) : (
                <>
                  <button onClick={() => act("trace")}>
                    <b>
                      <Flag size={17} />
                      Accept the truce
                    </b>
                    <span>
                      Close both borders for seven days, free of charge. Inspect
                      the stone at {w.map[tracks.trace].name}, then follow one
                      trail by day {lastNight(w)}. Other houses can still
                      attack.
                    </span>
                  </button>
                  <button onClick={close}>
                    <b>Decide later</b>
                    <span>The search starts when you accept.</span>
                  </button>
                </>
              )
            ) : current === "fork" ? (
              <>
                <div className="wolfClock">
                  Reach one destination by day {lastNight(w)} · The choice is
                  final
                </div>
                <button onClick={() => act("warn")}>
                  <b>
                    <Caravan size={17} />
                    Warn the sleds
                  </b>
                  <span>
                    Secure the sawmill at {w.map[tracks.warn].name}. The drivers
                    will reopen two closed passes for free. The toll keeper
                    escapes.
                  </span>
                </button>
                <button onClick={() => act("hunt")}>
                  <b>
                    <Swords size={17} />
                    Hunt the toll keeper
                  </b>
                  <span>
                    Clear the war camp at {w.map[tracks.hunt].name}. The
                    commander earns a matching 4★ Epic Glacier weapon. The sleds
                    go unwarned.
                  </span>
                </button>
              </>
            ) : at !== undefined ? (
              <button onClick={() => locate(at)}>
                <b>
                  <MapPin size={17} />
                  Show {w.map[at].name} on map
                </b>
                <span>
                  {current === "trace"
                    ? "Take the gold mine to inspect the milestone."
                    : current === "warn"
                      ? "Take the sawmill to warn the sleds."
                      : "Clear the war camp to take the weapon."}{" "}
                  Any company may visit a cleared site. Arrive by day{" "}
                  {lastNight(w)}.
                </span>
              </button>
            ) : (
              <button onClick={close}>
                <b>Return to the pass</b>
                <span>{ending}</span>
              </button>
            )}
          </div>
          {!replay && pages.length > 0 && (
            <nav aria-label="Replay the search">
              <span>Replay</span>
              {pages
                .filter((p) => p !== current)
                .map((p) => (
                  <button key={p} onClick={() => setReplay(p)}>
                    {garethLines[p][0]}
                  </button>
                ))}
            </nav>
          )}
        </section>
      </div>
    </main>
  );
}
