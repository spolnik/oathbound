import { useRef } from "react";
import {
  ChevronRight,
  MapPin,
  Wind,
  Flame,
  X,
  Crown,
  Shield,
} from "lucide-react";
import { type World, ready, holdings, siegeWins } from "./world";
import { names } from "../game";
import { Face, Item } from "../ui";
import { home } from "./realms";
import {
  clans,
  wings,
  belfry,
  muster,
  domination,
  gains,
  ashForecast,
  sky,
  wind,
  broken,
  activeClans,
  ashOffers,
  acceptClan,
  swear,
  rallyNeed,
  rally,
  lure,
  releaseNeed,
  free,
  hunt,
  huntLevel,
} from "./cinder";
import { chorusWatch } from "./cinderWatch";
import "./cinder.css";

type Props = {
  w: World;
  edit: (fn: (next: World) => void) => void;
  locate: (id: number) => void;
};
export function AshArt({
  cell,
  scene = false,
}: {
  cell: number;
  scene?: boolean;
}) {
  const size = scene ? 627 : 418,
    cols = scene ? 2 : 3;
  return (
    <svg
      className={scene ? "courtScene" : "ashArt"}
      aria-hidden="true"
      viewBox={[
        (cell % cols) * size + 3,
        Math.floor(cell / cols) * size + 3,
        size - 6,
        size - 6,
      ].join(" ")}
      preserveAspectRatio="xMidYMid slice"
    >
      <image
        href={
          scene ? "/atlas/cinder-bells.webp" : "/atlas/cinder-landmarks.webp"
        }
        width="1254"
        height="1254"
      />
    </svg>
  );
}
export function ashLabel(w: World, id: number) {
  if (!w.cinder) return;
  if (id === belfry) return "Bell House";
  return clans.find((c) => c.at === id)?.name;
}
export function AshMark({ w, id }: { w: World; id: number }) {
  const { index, shelter } = wind(w.day);
  return (
    <>
      {w.cinder!.bonds.map(
        (b, i) =>
          !b.fate &&
          sky(w, i).at === id && (
            <span key={i} className={"drakeMark wing" + i}>
              <AshArt cell={6 + i} />
              <b>
                {wings[i].name} · {sky(w, i).until - w.day}d
              </b>
            </span>
          ),
      )}
      {id === clans[index].at ? (
        <span className="windMark" title="Ash storm">
          <Wind size={16} />
        </span>
      ) : id === clans[shelter].at ? (
        <span className="windMark refuge">+45</span>
      ) : null}
    </>
  );
}
function pledgePrice(h: (typeof clans)[number]) {
  return [h.wood && h.wood + " wood", h.ore && h.ore + " ore"]
    .filter(Boolean)
    .join(" + ");
}
function Oath({ i, w, edit, locate }: Props & { i: number }) {
  const h = clans[i],
    owns = w.map[h.at].owner === 0,
    sworn = w.cinder!.sworn.includes(i),
    p = w.sides[0];
  return !owns ? (
    <button onClick={() => locate(h.at)}>
      <MapPin size={14} />
      {sworn ? "Retake" : "Find"} {h.name}
    </button>
  ) : sworn ? (
    <strong>Sworn · +1 voice daily</strong>
  ) : (
    <button
      disabled={p.wood < h.wood || (p.save.ore ?? 0) < h.ore}
      onClick={() => edit((n) => swear(n, i))}
    >
      Pledge · {pledgePrice(h)}
    </button>
  );
}
function HallOutlook({
  w,
  i,
  now,
}: {
  w: World;
  i: number;
  now: ReturnType<typeof ashForecast>;
}) {
  const sworn = w.cinder!.sworn.includes(i),
    held = w.map[clans[i].at].owner === 0;
  if (held && sworn) return null;
  const after = ashForecast(w, i);
  const ahead = now.voicesDay - after.voicesDay,
    delay = after.crownDay - now.crownDay;
  if (!ahead && !delay) return null;
  return (
    <div className="ashOutlook">
      <span>
        {sworn ? "If retaken" : held ? "If pledged" : pledgePrice(clans[i])}
      </span>
      {ahead > 0 && <span>Voices {ahead}d sooner</span>}
      {delay > 0 && <span>Crown {delay}d later</span>}
    </div>
  );
}
function Dragon({ i, w, edit, locate }: Props & { i: number }) {
  const d = wings[i],
    b = w.cinder!.bonds[i],
    p = w.sides[0],
    gift = p.save.gear.find((g) => g.id === b.gift),
    { at, until, next, lured } = sky(w, i),
    here = p.position === at,
    need = releaseNeed(w, i);
  return (
    <section className={"ashDrake wing" + i}>
      <AshArt cell={6 + i} />
      <div>
        <small>
          {d.title} · Lv {huntLevel(w, i)}
        </small>
        <h3>{d.name}</h3>
        {b.fate ? (
          <strong>
            {b.fate} ·{" "}
            {b.fate === "Freed" ? "Protects your army" : "Empowers your army"}
          </strong>
        ) : (
          <>
            <button className="trackWing" onClick={() => locate(at)}>
              <MapPin size={14} />
              {w.map[at].name} · {until - w.day}d {lured ? "· Lured" : ""}
            </button>
            <button className="nextWing" onClick={() => locate(next)}>
              Day {until} → {w.map[next].name}
            </button>
          </>
        )}
      </div>
      {gift && (
        <div className="wingTrophy">
          <Item g={gift} />
          <span>Equip in Knights</span>
        </div>
      )}
      {!b.fate && (
        <div className="wingActions">
          {here ? (
            <>
              <button disabled={!!need} onClick={() => edit((n) => free(n, i))}>
                {need ?? "Free " + d.name}
              </button>
              <button
                className="huntWing"
                onClick={() => edit((n) => hunt(n, i))}
              >
                Hunt {d.name}
              </button>
            </>
          ) : !lured && activeClans(w).length ? (
            <>
              {activeClans(w).map((j) => (
                <button
                  key={j}
                  disabled={
                    p.wood < 6 ||
                    w.cinder!.bonds.some(
                      (other, k) => k !== i && other.lure?.at === clans[j].at,
                    )
                  }
                  onClick={() => edit((n) => lure(n, i, j))}
                >
                  <Flame size={14} />
                  {clans[j].name} · 6 wood
                </button>
              ))}
            </>
          ) : (
            <p>
              {lured
                ? "Pitch smoke grants Defense up and Regeneration in this hunt."
                : "Ride here or swear a clan to lure the drake."}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
function Chorus({ w, edit }: Pick<Props, "w" | "edit">) {
  const need = rallyNeed(w);
  return w.cinder!.rally ? (
    <strong>{need ?? "Hold until day " + w.cinder!.rally}</strong>
  ) : (
    <button disabled={!!need} onClick={() => edit((n) => rally(n))}>
      {need ?? "Ring the bells"}
    </button>
  );
}
export function AtAsh({
  w,
  edit,
  locate,
  selected,
}: Props & { selected: number }) {
  const i = clans.findIndex((h) => h.at === selected);
  const nearby = [0, 1].filter(
    (j) => !w.cinder!.bonds[j].fate && sky(w, j).at === selected,
  );
  if (!nearby.length && selected !== belfry && i < 0) return null;
  return (
    <section className="ashSite">
      {i >= 0 && (
        <>
          <b>{clans[i].name}</b>
          <p>{clans[i].story}</p>
          {w.map[selected].owner === 0 ? (
            <Oath {...{ i, w, edit, locate }} />
          ) : (
            <p>Take this hall to secure its pledge.</p>
          )}
        </>
      )}
      {selected === belfry && (
        <>
          <b>Bell House</b>
          <p>
            Hold this village and two sworn halls for three dawns after ringing.
          </p>
          <Chorus {...{ w, edit }} />
        </>
      )}
      {nearby.map((j) => (
        <div key={j}>
          <p>
            {wings[j].name} · Lv {huntLevel(w, j)} · Leaves on day{" "}
            {sky(w, j).until}.{" "}
            {w.sides[0].position !== selected
              ? "Ride here to free or hunt the drake."
              : "Hunting ends the chance of a peaceful victory."}
          </p>
          {w.sides[0].position === selected && (
            <>
              <button
                disabled={!!releaseNeed(w, j)}
                onClick={() => edit((n) => free(n, j))}
              >
                {releaseNeed(w, j) ?? "Free " + wings[j].name}
              </button>
              <button
                className="huntWing"
                onClick={() => edit((n) => hunt(n, j))}
              >
                Hunt {wings[j].name}
              </button>
            </>
          )}
        </div>
      ))}
    </section>
  );
}
export function CinderCouncil({ w, edit, locate }: Props) {
  const modal = useRef<HTMLDialogElement>(null),
    c = w.cinder!,
    p = w.sides[0],
    offers = ashOffers(w),
    { index, shelter, until } = wind(w.day);
  const jump = (id: number) => {
    modal.current?.close();
    locate(id);
  };
  const gain = gains(w, w.day + 1),
    forecast = ashForecast(w),
    watch = chorusWatch(w);
  return (
    <>
      <button
        className={
          "groveTrigger ashTrigger" + (watch?.danger ? " ashAlarm" : "")
        }
        aria-label="Dragon bonds"
        onClick={() => {
          modal.current?.showModal();
          modal.current?.scrollTo(0, 0);
        }}
      >
        <AshArt cell={6} />
        <span>
          <b>Dragon bonds</b>
          <em>
            {watch?.danger
              ? "Enemy near " + watch.danger.name
              : c.rally
                ? "Hold until day " + c.rally
                : offers.length
                  ? "A champion awaits"
                  : broken(w) + "/2 · " + c.voices + "/" + muster + " voices"}
          </em>
        </span>
        <ChevronRight size={17} />
      </button>
      <dialog
        className="groveBook ashBook"
        ref={modal}
        aria-label="Dragon bonds"
      >
        <button
          className="groveClose"
          aria-label="Close dragon bonds"
          onClick={() => modal.current?.close()}
        >
          <X size={20} />
        </button>
        <header className="groveHeader">
          <AshArt scene cell={broken(w) === 2 ? 2 : 1} />
          <div>
            <small>VI · The Cinder Throne · Day {w.day}</small>
            <h2>Dragon bonds</h2>
            <p>
              {watch
                ? c.rally
                  ? "The children are singing. Guard the bells until the last dawn."
                  : "Sarra and Orruk fly free. Choose your posts before you ring the bells."
                : "Free both drakes to wake the children with song. Slaying a drake grants 16 voices and siege strength, but rules out peace."}
            </p>
          </div>
        </header>
        <div className="ashLedger">
          <div className="ashChapters">
            {[
              ["Clan halls", ".ashHalls"],
              ["Drakes", ".ashDrake"],
              ["Victory", ".ashEnd"],
            ].map(([label, where]) => (
              <button
                key={label}
                onClick={() =>
                  modal.current
                    ?.querySelector(where)
                    ?.scrollIntoView({ block: "center" })
                }
              >
                {label}
              </button>
            ))}
            <button
              aria-label="Back to map"
              onClick={() => modal.current?.close()}
            >
              Map
            </button>
          </div>
          {watch && (
            <section className="ashWatch" aria-label="Chorus defenses">
              <h3>
                <Shield size={16} />{" "}
                {c.rally
                  ? "Hold until day " + c.rally
                  : "Before the bells ring"}
              </h3>
              <p>
                Keep the Bell House and two sworn halls for three dawns.{" "}
                {watch.halls === 3
                  ? "One hall can fall."
                  : watch.halls === 2
                    ? "Both remaining halls must stand."
                    : "You need " + (2 - watch.halls) + " more."}
              </p>
              <div>
                {watch.posts.map(
                  ({ at, name, held, sworn, guard, nearby }, index) => (
                    <button
                      key={at}
                      onClick={() => jump(at)}
                      className={
                        nearby.length ? "alarm" : !held || !sworn ? "lost" : ""
                      }
                    >
                      <AshArt cell={index === 0 ? 1 : 2 + index} />
                      <span>
                        <MapPin size={13} />
                        {name}
                      </span>
                      <small>
                        {!held
                          ? "Take control"
                          : !sworn
                            ? "Pledge needed"
                            : guard === undefined
                              ? "No company"
                              : names[guard] + " on guard"}
                      </small>
                      {nearby.length > 0 && (
                        <strong>
                          {names[nearby[0].captain]} nearby
                          {nearby.length > 1 ? " +" + (nearby.length - 1) : ""}
                        </strong>
                      )}
                    </button>
                  ),
                )}
              </div>
            </section>
          )}
          <div className="ashMeters">
            <div>
              <b>Clan voices</b> {c.voices}/{muster}{" "}
              <em>+{Math.min(gain.voices, muster - c.voices)} at dawn</em>
              <progress
                aria-label="Clan voices"
                value={c.voices}
                max={muster}
              />
              <span className="ashDue">
                {c.voices === muster
                  ? "Voices gathered"
                  : "Full on day " + forecast.voicesDay}
              </span>
            </div>
            <div>
              <b>Mardok’s crown</b> {c.crown}/{domination}{" "}
              <em>+{Math.min(gain.crown, domination - c.crown)} at dawn</em>
              <progress
                aria-label="Crown power"
                value={c.crown}
                max={domination}
              />
              <span className="ashDue">
                {c.crown === domination
                  ? ready(w, 1)
                    ? "Mardok can besiege you"
                    : "Crown full · War goals remain"
                  : "Full on day " + forecast.crownDay}
              </span>
            </div>
          </div>
          <p className="ashAssumption">
            Dates assume current borders and shifting winds. Each hall shows how
            the dates change if you hold it with a pledge from today.
          </p>
          {offers.length > 0 && (
            <div className="ashRecruit">
              <strong>Choose one ally</strong>
              {offers.map((id) => (
                <button key={id} onClick={() => edit((n) => acceptClan(n, id))}>
                  {id === -1 ? (
                    "Train · 800 XP"
                  ) : (
                    <>
                      <Face id={id} />
                      <span>
                        <b>{names[id]}</b>
                        {id === 47
                          ? "Gave up her throne to lead the archers."
                          : "Brought the broken standard out of the fire."}
                      </span>
                    </>
                  )}
                </button>
              ))}
            </div>
          )}
          <div className="ashCast">
            <Wind size={19} />
            <span>
              <b>{clans[index].name} under ash</b> · Trade goes to{" "}
              {clans[shelter].name} until day {until}. Sheltered halls earn 45
              gold and strengthen their ruler. Sworn halls keep trading in
              storms.
            </span>
          </div>
          <div className="ashHeading">
            <h3>Clan halls</h3>
            <span>
              {p.wood} wood · {p.save.ore ?? 0} ore
            </span>
          </div>
          <div className="ashHalls">
            {clans.map((h, i) => (
              <section key={h.at}>
                <button onClick={() => jump(h.at)} className="ashHall">
                  <AshArt cell={3 + i} />
                  <span>
                    <small>
                      {i === index
                        ? "Ash storm"
                        : i === shelter
                          ? "Trade +45"
                          : "Clear"}{" "}
                      ·{" "}
                      {w.map[h.at].owner === 0
                        ? "Yours"
                        : w.map[h.at].owner === null
                          ? "Wild"
                          : "Rival"}
                    </small>
                    <b>{h.name}</b>
                    {w.map[h.at].name}
                  </span>
                </button>
                <Oath i={i} w={w} edit={edit} locate={jump} />
                <HallOutlook i={i} w={w} now={forecast} />
              </section>
            ))}
          </div>
          <div className="ashHeading">
            <h3>The hunt</h3>
            <span>{broken(w)}/2 bonds broken</span>
          </div>
          <p>
            Ride to a drake or lure it to a sworn hall for four days. Wild
            drakes give Mardok Attack and Speed up in local field battles. To
            free one, meet it while holding two sworn halls with 40 voices for
            the first bond and 84 for the second. Either choice awards inscribed
            gear.
          </p>
          <div className="ashPair">
            {[0, 1].map((i) => (
              <Dragon key={i} i={i} w={w} edit={edit} locate={jump} />
            ))}
          </div>
          <div className="ashPair ashEnd">
            <div>
              <h3>
                <Shield size={17} /> The chorus
              </h3>
              <p>
                Free both drakes, swear all three clans and gather {muster}{" "}
                voices. Ring the bells and hold two sworn halls and the Bell
                House for three dawns.
              </p>
              <div>
                <button onClick={() => jump(belfry)}>Bell House</button>
                <Chorus w={w} edit={edit} />
              </div>
            </div>
            <div>
              <h3>
                <Crown size={17} /> The siege
              </h3>
              <p>
                Break both bonds and gather {muster} voices. March on Basalt
                Citadel. Mardok can siege at {domination} crown power if he
                meets his war goals.
              </p>
              <div>
                <button onClick={() => jump(home[1])}>
                  {ready(w, 0) ? "March on Basalt" : "Basalt Citadel"}
                </button>
                <span>
                  {holdings(w, 0)}/5 estates · {p.wins}/{siegeWins(w, 0)} wins
                </span>
              </div>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
