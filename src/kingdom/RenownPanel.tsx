import { banners } from "./lostBanners";
import { InspectHeirloom } from "../Hoard";
import { adventure, inherited, type Adventure } from "./campaignStories";
import { heirloomIndex } from "./heirlooms";
import { CampaignPlan } from "./CampaignPlan";
import { runeOrder } from "../contests";
import { effects } from "../status";
import { inscriptions } from "./treasure";
import {
  useEffect,
  useRef,
  useState,
  useImperativeHandle,
  type Ref,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  Award,
  Castle,
  Check,
  ChevronRight,
  Crown,
  Flag,
  LockKeyhole,
  MapPin,
  ScrollText,
  Shield,
  Swords,
  Trophy,
  X,
} from "lucide-react";
import { names, numerals, scenery } from "../game";
import { illustration } from "../art";
import { Face, HeirloomArt } from "../ui";

import { Narrator } from "./Narrator";
import { campaign, type Side } from "./realms";
import { type World, holdings, siegeWins } from "./world";
import {
  barred,
  conditions,
  division,
  divisions,
  landmarks,
  points,
  regions,
  reputation,
  thresholds,
  venueName,
  type Trial,
} from "./renown";
import {
  boutsLeft,
  busy,
  challenger,
  enterTrial,
  floors,
  mythicalChance,
  opposition,
  preview,
  progress,
  restriction,
  season,
  trialLimit,
} from "./trials";
import { arenaLines, gateLines, sceneIndex } from "./warStories";
import {
  amberForge,
  construct,
  deepClaim,
  works,
  bargain,
  chambers,
  clans,
} from "./deepCourt";
import "./renown.css";

type Edit = (fn: (world: World) => void) => void;
type Props = { w: World; edit: Edit };
export function Window({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const node = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = node.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return createPortal(
    <dialog className="rnDialog" aria-label={title} ref={node} onCancel={close}>
      <button className="rnX" aria-label="Close" onClick={close}>
        <X size={21} />
      </button>
      {children}
    </dialog>,
    document.body,
  );
}
function Procession({ w, index }: { w: World; index: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    import("../arena/processionGate")
      .then(({ marchGate }) => {
        if (ref.current && !controller.signal.aborted)
          return marchGate(
            ref.current,
            w.sides[0].save,
            index,
            controller.signal,
          );
      })
      .catch(() => {
        if (ref.current) ref.current.hidden = true;
      });
    return () => controller.abort();
  }, [index, w]);
  return <canvas aria-label="Your company crosses the border" ref={ref} />;
}
export function BorderOpening({ w, edit }: Props) {
  const r = w.renown![0],
    index = r.announced ?? 1;
  if (index >= r.opened.length) return null;
  const close = () =>
    edit((next) => {
      next.renown![0].announced = index + 1;
    });
  return (
    <Window title="Border opened" close={close}>
      <div
        className="rnOpening"
        style={{
          backgroundImage:
            "url(/" +
            ["", "road", "keep", "lethwyn", "court"][index] +
            ".webp)",
        }}
      >
        <div className="rnDoors">
          <i />
          <i />
        </div>
        <Procession w={w} index={index} />
        <Narrator passages={[gateLines[index - 1]]} />
        <div className="rnAnnouncement">
          <small>
            Region {numerals[index]} · Day {w.day}
          </small>
          <h1>{regions[index]}</h1>
          <p>{gateLines[index - 1]}</p>
          <button className="primary" onClick={close}>
            Ride onward
          </button>
        </div>
      </div>
    </Window>
  );
}
const art = [
  "tower",
  "court",
  "chapel",
  "wood",
  "crypt",
  "ice",
  "cinder",
  "atlas/karth-deep",
  "forge",
];
const poster = [60, 8, 11, 51, 66, 65, 67, 55, 16];
const venueTitle = (w: World, i: number) =>
  i === -1 ? "Reputation" : i === -2 ? "Rival dispatches" : venueName(w, 0, i);
const tiers = [
  "#100 · Gold and XP",
  "#75 · Bronze, 200 gems",
  "#50 · Silver, Corvin",
  "#25 · Gold, Thorek",
  "#10 · Grandmaster, Rhaz the Pit Marshal",
  "#3 · King's Challenger, Coalheart",
  "#1 · Sovereign, Mythical Edric the Sun Sovereign",
];
function Ledger({ w, s }: { w: World; s: Side }) {
  const r = w.renown![s],
    lord = w.sides[s],
    score = reputation(r),
    current = r.opened.length;
  return (
    <>
      <div
        className="rnPanorama"
        style={{
          backgroundImage: "url(/" + (s ? "cinder" : "road") + ".webp)",
        }}
      >
        <small>
          {s
            ? names[campaign[w.chapter].enemy] +
              " · " +
              campaign[w.chapter].citadel
            : "Your kingdom · " + campaign[w.chapter].homeland}
        </small>
        <h1>{score.toLocaleString("en-US")} reputation</h1>
        <p>
          Tower {r.floor} · Arena #{r.rank} ·{" "}
          {r.chapters.filter((n) => n === 12).length} adventures
        </p>
      </div>
      <div className="rnBody">
        {s === 1 && (
          <div className="rnNews">
            <small>Latest intelligence</small>
            <p>{r.reports[0] ?? "Scouts await news from the east."}</p>
          </div>
        )}
        <ol className="rnRoute">
          {regions.map((name, i) => {
            const checks = conditions(w, s, i);
            return (
              <li
                key={i}
                data-state={
                  i < current ? "open" : i === current ? "next" : "sealed"
                }
              >
                <span>{i < current ? <Check size={17} /> : numerals[i]}</span>
                <div>
                  <b>{name}</b>
                  <em>
                    {i < current
                      ? "Opened day " + r.opened[i]
                      : thresholds[i].toLocaleString("en-US") + " reputation"}
                  </em>
                  {current === i && (
                    <progress value={score} max={thresholds[i]} />
                  )}
                  {checks.length > 0 && i >= current && (
                    <details open={i === current}>
                      <summary>
                        {i === 2 ? "Complete all four" : "Complete any four"} ·{" "}
                        {checks.filter((c) => c[1]).length}/4
                      </summary>
                      {checks.map(([text, done]) => (
                        <p key={text} data-met={done}>
                          {done ? "✓" : "◇"} {text}
                        </p>
                      ))}
                    </details>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        <p>
          Siege · {lord.wins}/{siegeWins(w, s)} field victories ·{" "}
          {holdings(w, s)}/5 estates · {lord.seals.length}/
          {campaign[w.chapter].target} seals
        </p>
        <details className="rnHistory">
          <summary>How to earn reputation</summary>
          <p>
            First victories and milestones count once per crown. Reclaiming a
            mine or repeating a hunt earns no extra reputation.
          </p>
          <p>
            Neutral guard +20 · Estate +30 · Construction +40 · Keep upgrade
            +250 · Tower floor +10 or guardian +150 · Arena division +200 ·
            Adventure +350 · Dragon difficulty +200 · Settlement +250 · Rival
            commander +150 · Major quest +300
          </p>
        </details>
        <details className="rnHistory" open={!!s}>
          <summary>
            {s ? "Dispatches" : "Deeds"} ·{" "}
            {s ? r.reports.length : r.deeds.length}
          </summary>
          {s
            ? r.reports.map((text, k) => <p key={k}>{text}</p>)
            : r.deeds
                .slice()
                .reverse()
                .map((d) => (
                  <p key={d.key}>
                    <b>+{points[d.kind]}</b> Day {d.day} · {d.title}
                  </p>
                ))}
        </details>
      </div>
    </>
  );
}
function Underworks({ w, edit }: Props) {
  const r = w.renown![0];
  return (
    <div className="rnWorks">
      <div className="rnDepth" aria-label="Underkeep galleries">
        {chambers.map((name, j) => {
          const row = Math.floor(j / 4);
          return (
            <span
              key={j}
              className={j < r.cave ? "won" : j === r.cave ? "next" : ""}
              style={{
                gridColumn: row === 1 ? 4 - (j % 4) : (j % 4) + 1,
                gridRow: row + 1,
              }}
            >
              <b>{j < r.cave ? "✓" : j + 1}</b>
              {name}
            </span>
          );
        })}
      </div>
      <small>
        Hearthhold · {r.amber} amber · {r.influence} influence
      </small>
      <p>
        {r.cave < 4
          ? "The Saltborn guard the wells. Take three chambers to found a settlement."
          : r.cave < 8
            ? "The Bell Founders will raise a lift once you secure the seventh hall."
            : "The Obsidian Court will recognise a crown that defeats its buried king."}
      </p>
      {works.map((site, i) => (
        <button
          key={i}
          disabled={
            r.works.includes(i) ||
            site.at > r.cave ||
            site.cost > r.amber ||
            (i > 0 && !r.works.includes(0))
          }
          onClick={() => edit((next) => construct(next, 0, i))}
        >
          <b>
            {r.works.includes(i) ? "✓ " : site.cost + " ◆ "}
            {site.name}
          </b>{" "}
          · Hall {site.at}
          <br />
          {site.effect}
        </button>
      ))}
      {clans.map(([name, benefit], j) => (
        <button
          key={j}
          disabled={
            r.cave < 4 * (j + 1) || r.influence < 3 || r.clans?.includes(j)
          }
          onClick={() => edit((next) => bargain(next, 0, j))}
        >
          <b>
            {r.clans?.includes(j) ? "✓ " : ""}
            {name}
          </b>{" "}
          · Hall {4 * (j + 1)}
          <br />
          {benefit} · 3 influence
        </button>
      ))}
      <button
        disabled={!r.works.includes(1) || r.amber < 15}
        onClick={() => edit((next) => amberForge(next, 0))}
      >
        Forge Sunderspark · 15 amber
      </button>
      {[2, 4].includes(w.chapter) && (
        <button
          disabled={
            r.opened.length < 5 ||
            r.cave < 12 ||
            r.works.length < 4 ||
            r.amber < 20 ||
            r.influence < 10
          }
          onClick={() => edit((next) => deepClaim(next, 0))}
        >
          Claim the deep crown · Region V, all halls and works, 20 amber and 10
          influence
        </button>
      )}
    </div>
  );
}
function Finale({
  story,
  path,
  inherited,
}: {
  story: Adventure;
  path: number;
  inherited: boolean;
}) {
  const [inspect, toggle] = useState(false);
  const relic = story.relic;
  const mark = relic && inscriptions[relic[2]];
  return (
    <>
      <div className="rnFinale">
        <div>
          <small>Final boss · {names[story.boss]}</small>
          {!inherited && (
            <p>
              {story.opening.map((id) => effects[id][0]).join(" + ")} · 2 turns
            </p>
          )}
          {path >= 0 && !inherited && (
            <p className="rnBoon">
              Your party · {effects[story.boons[path]][0]} · 2 turns
            </p>
          )}
        </div>
        {relic && mark && (
          <button
            className="rnPrize"
            aria-expanded={inspect}
            onClick={() => toggle(!inspect)}
          >
            <HeirloomArt index={heirloomIndex(relic[0])} />
            <div>
              <small>
                {relic[0]} · {inspect ? "Close 3D" : "Inspect 3D"}
              </small>
              <p>
                {mark[2]}% {mark[3]}
              </p>
            </div>
          </button>
        )}
      </div>
      {inspect && relic && <InspectHeirloom index={heirloomIndex(relic[0])} />}
    </>
  );
}
function Venue({
  w,
  edit,
  i,
  locate,
}: {
  w: World;
  edit: Edit;
  i: number;
  locate: (n: number) => void;
}) {
  const [choice, choose] = useState<0 | 1>(),
    [special, select] = useState<Trial["special"]>();
  const r = w.renown![0],
    site = landmarks(0)[i],
    seen = r.discovered.includes(i),
    arena = i === 1,
    book = i >= 2 && i <= 6,
    k = i - 2;
  const story = book ? adventure(w, 0, k) : undefined;
  const cleared = progress(r, i) === trialLimit[i],
    ended = cleared && !special;
  const trial = preview(r, i, special),
    n = trial.step;
  const fork = book && n === 5,
    scene = book ? sceneIndex(n, r.choices[k]) : 0;
  const enemy = ended ? undefined : opposition(w, 0, { ...trial, choice });
  const intro = story
    ? story.lines[scene]
    : arena
      ? arenaLines[special === "defence" ? 1 : special ? 2 : 0]
      : "";
  const reason =
    restriction(w, 0, i, special) ||
    (fork && choice === undefined ? "Choose a path" : "");
  const champion = arena
    ? r.rank === 1
      ? r.champion?.[0]
      : challenger(w, 1).foes[0]
    : undefined;
  const image =
    i === 0
      ? [60, 61, 62, 63][Math.floor((n - 1) / 10) % 4]
      : (champion ?? story?.boss ?? poster[i]);
  return (
    <>
      <div
        className="rnPanorama rnScene"
        style={{
          backgroundImage:
            "url(/" + (story ? scenery[story.ground] : art[i]) + ".webp)",
        }}
      >
        <div
          className="rnPortrait"
          data-statue={arena}
          style={illustration(image)}
        />
        <small>
          {seen
            ? i === 0
              ? floors(n)
              : arena
                ? divisions[division(r.rank)]
                : i === 7
                  ? "Beneath the mountain"
                  : i === 8
                    ? "Drake hunt"
                    : "Adventure " + numerals[k]
            : "Undiscovered · " + w.map[site].name}
        </small>
        <h1>{venueName(w, 0, i)}</h1>
        <p>
          {arena
            ? "Statue of " + names[image] + " · Reigning champion"
            : story
              ? story.promise
              : i === 0
                ? "100 floors · Mythical at the summit"
                : i === 7
                  ? "Three clans · Twelve halls"
                  : "Ashwing · Black Ashwing"}
        </p>
      </div>
      <div className="rnBody">
        {!seen && (
          <div className="rnNews">
            <p>
              Visit {w.map[site].name} and defeat any guards. Once discovered,
              send a company here from anywhere.
            </p>
            <button className="primary" onClick={() => locate(site)}>
              <MapPin size={16} /> Find on map{" "}
              {barred(w, 0, site) ? "· Border sealed" : ""}
            </button>
          </div>
        )}
        {arena ? (
          <>
            <div className="rnContest">
              <b>#{r.rank}</b>
              <span>
                {boutsLeft(w, r)}/3 bouts left today
                <br />
                {r.influence} influence · +{Math.min(20, r.influence) * 3} gems
                per week
              </span>
            </div>
            <div className="rnOptions">
              {([undefined, "tournament", "defence"] as const).map(
                (mode, j) => (
                  <button
                    key={j}
                    aria-pressed={special === mode}
                    onClick={() => select(mode)}
                  >
                    {["Climb", "Tournament", "Defend"][j]}
                  </button>
                ),
              )}
            </div>
            <p>
              {special === "defence"
                ? "Defend once each week for 2 influence. A loss or missed challenge costs one rank."
                : special
                  ? "Weekly tournament · Win a jewel, 120 gems and 5 influence."
                  : "Climb one rank per victory. Each new division earns 200 reputation."}
            </p>
            <details className="rnHistory">
              <summary>Seven divisions · Best rank #{r.best}</summary>
              {tiers.map((text, j) => (
                <p key={j} data-met={j <= division(r.best)}>
                  {text}
                </p>
              ))}
            </details>
          </>
        ) : (
          <>
            {(i !== 7 || !seen) && (
              <div className={"rnSteps" + (i === 0 ? " rnSpire" : "")}>
                {Array.from(
                  { length: i === 0 ? 10 : trialLimit[i] },
                  (_, idx) => {
                    const a =
                      i === 0
                        ? Math.min(90, Math.floor(progress(r, i) / 10) * 10) +
                          idx +
                          1
                        : idx + 1;
                    return (
                      <span
                        key={a}
                        data-met={a <= progress(r, i)}
                        aria-current={n === a ? "step" : undefined}
                      >
                        {a}
                      </span>
                    );
                  },
                )}
              </div>
            )}
            {i === 0 && (
              <p>
                Checkpoint {Math.floor(r.floor / 10) * 10} · Progress saved each
                floor. Every fifth floor drops jewellery. Floor{" "}
                {Math.min(100, Math.ceil(n / 10) * 10)} awards 500 gems and a{" "}
                {mythicalChance(Math.min(100, Math.ceil(n / 10) * 10))}% chance
                of Flamus.
              </p>
            )}
            {i === 7 && seen && (
              <>
                <Underworks {...{ w, edit }} />
                {r.works.includes(2) && (
                  <button className="secondary" onClick={() => locate(site)}>
                    Find tunnel to {w.map[33].name} · 45 MP
                  </button>
                )}
              </>
            )}
            {i === 8 && (
              <p>
                Defeat each dragon once for 200 reputation. Defeating Ashwing on
                the map also unlocks the hard fight.
              </p>
            )}
          </>
        )}
        {seen && enemy?.rune && (
          <div className="rnRune" style={{ borderColor: enemy.rune.color }}>
            <strong style={{ color: enemy.rune.color }}>
              ✧ {enemy.rune.name} rune · {effects[enemy.rune.effect][0]}
            </strong>
            <p>
              {runeOrder(enemy.rune)} to give your company the bonus for two
              turns. The rune moves every three rounds.{" "}
              {arena
                ? "Either company can claim it."
                : "If you miss it, the Tower guards gain the bonus."}
            </p>
          </div>
        )}
        {arena && seen && (
          <details className="rnHistory">
            <summary>Rankings · 100 challengers</summary>
            <div className="rnLadder">
              {Array.from({ length: 100 }, (_, j) => {
                const rank = j + 1,
                  op = challenger(w, rank),
                  self = rank === r.rank;
                return (
                  <div key={rank} data-met={self}>
                    <b>
                      #{rank} {self ? "Your company" : names[op.foes[0]]}
                    </b>
                    <span>
                      {self ? divisions[division(rank)] : "Lv. " + op.lv}
                    </span>
                    <div>
                      {(self ? w.sides[0].save.team : op.foes).map((id) => (
                        <Face key={id} id={id} />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </details>
        )}
        {story && (
          <Finale
            story={story}
            inherited={inherited(w, 0, k)}
            path={choice ?? r.choices[k]}
          />
        )}
        {intro && seen && !ended && (
          <div className="rnTale">
            <p>{intro}</p>
            <Narrator key={intro} passages={[intro]} />
          </div>
        )}
        {fork && seen && story && (
          <div className="rnOptions">
            {story.choices.map((c, j) => (
              <button
                key={c}
                aria-pressed={choice === j}
                onClick={() => choose(j as 0 | 1)}
              >
                {c}
                <br />
                {j ? "+4 ore" : "+25 gems"} per stage
                {!inherited(w, 0, k) && (
                  <strong>{effects[story.boons[j]][0]} in the finale</strong>
                )}
              </button>
            ))}
          </div>
        )}
        {story && r.choices[k] >= 0 && (
          <p>Chosen path · {story.choices[r.choices[k]]}</p>
        )}
        {enemy && seen && (
          <>
            {!book && (
              <div className="rnOpposition">
                <div>
                  <small>
                    Level {enemy.lv} {enemy.boss ? "· Boss" : ""}
                  </small>
                  <h3>{enemy.title}</h3>
                  {enemy.rival && (
                    <p>
                      {enemy.rival.gear.length} items ·{" "}
                      {enemy.foes.map((h) => names[h]).join(", ")}
                    </p>
                  )}
                </div>
                <div>
                  {enemy.foes.map((id, j) => (
                    <Face key={j} id={id} />
                  ))}
                </div>
              </div>
            )}
            {(!fork || choice !== undefined) && (
              <CampaignPlan
                w={w}
                edit={edit}
                title={enemy.title}
                q={{
                  type: "neutral",
                  at: site,
                  attacker: 0,
                  trial: { ...trial, choice },
                }}
              />
            )}
            <div className="rnFight">
              {book ? (
                <div className="rnGuard">
                  <div>
                    <small>
                      Stage {n} · Level {enemy.lv}
                      {enemy.boss ? " · Boss" : ""}
                    </small>
                    <p>One expedition · No MP</p>
                  </div>
                  <div aria-label="Opponents">
                    {enemy.foes.map((id, j) => (
                      <Face key={j} id={id} />
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  <small>{names[w.sides[0].save.team[0]]}’s company</small>
                  <p>
                    {arena
                      ? "One of three daily bouts"
                      : "One expedition per company per day"}{" "}
                    · No MP
                  </p>
                </div>
              )}
              <button
                className="primary"
                disabled={!!reason}
                onClick={() =>
                  edit((next) => enterTrial(next, 0, i, choice, special))
                }
              >
                {reason || "Fight"}
              </button>
            </div>
          </>
        )}
        {ended && <p className="warGain">Completed · {venueName(w, 0, i)}</p>}
      </div>
    </>
  );
}
export function RenownPanel({
  openPage,
  w,
  edit,
  selected,
  locate,
}: Props & {
  openPage?: Ref<(i: number) => void>;
  selected: number;
  locate: (n: number) => void;
}) {
  const [page, show] = useState<number>(),
    r = w.renown![0],
    score = reputation(r),
    next = r.opened.length;
  useImperativeHandle(openPage, () => show, []);
  const venue = landmarks(0).indexOf(selected);
  const dispatch = w.renown![1].reports[0];
  return (
    <>
      <div className="rnEntry">
        <button onClick={() => show(-1)}>
          <Crown size={18} />
          <span>
            Reputation · {score}
            {next < 5 ? " / " + thresholds[next] : ""}
            <small>
              {regions[next - 1]} · {r.discovered.length}/9 found
            </small>
          </span>
          <ChevronRight size={17} />
        </button>
        {dispatch?.includes("Day " + (w.day - 1) + " · ") && (
          <button className="rnIntel" onClick={() => show(-2)}>
            {dispatch.split(" · ").slice(2).join(" · ")}
          </button>
        )}
        {venue >= 0 && (
          <button onClick={() => show(venue)}>
            <Flag size={16} />
            {venueName(w, 0, venue)} ·{" "}
            {r.discovered.includes(venue) ? "Enter" : "Explore"}
          </button>
        )}
      </div>
      {page !== undefined && (
        <Window title="Wars of Renown" close={() => show(undefined)}>
          <div className="rnGrid">
            <div className="rnRail">
              <small>Wars of Renown</small>
              {[-1, -2, 0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
                const Icon =
                  i === -1
                    ? Crown
                    : i === -2
                      ? Shield
                      : i === 0
                        ? Castle
                        : i === 1
                          ? Trophy
                          : i === 7
                            ? Award
                            : i === 8
                              ? Swords
                              : ScrollText;
                const open = i < 0 || r.discovered.includes(i);
                return (
                  <button
                    key={i}
                    aria-pressed={page === i}
                    onClick={() => show(i)}
                  >
                    <Icon size={16} />
                    {venueTitle(w, i)}
                    <em>
                      {open ? (
                        i < 0 ? (
                          reputation(w.renown![i === -1 ? 0 : 1])
                        ) : i === 1 ? (
                          "#" + r.rank
                        ) : (
                          progress(r, i) + "/" + trialLimit[i]
                        )
                      ) : (
                        <LockKeyhole size={13} />
                      )}
                    </em>
                  </button>
                );
              })}
              <p>
                {busy(w, 0)
                  ? "This company has orders."
                  : "Choose an expedition or up to three Arena bouts for this company today."}
              </p>
            </div>
            <div className="rnPage" key={page}>
              {page < 0 ? (
                <>
                  {page === -1 && w.banners && (
                    <details className="lostLedger">
                      <summary>
                        Lost banners ·{" "}
                        {w.banners.filter((b) => b.claimed === 0).length}/
                        {w.banners.length} trophies
                      </summary>
                      <p>
                        Scout ruins, shrines and war camps to find legendary
                        champions. Only the first victor claims each weapon.
                      </p>
                      {w.banners
                        .filter(
                          (b) =>
                            w.sides[0].seen.includes(b.at) ||
                            b.claimed !== undefined,
                        )
                        .map((b) => (
                          <button
                            className="secondary"
                            key={b.at}
                            onClick={() => {
                              show(undefined);
                              locate(b.at);
                            }}
                          >
                            {banners[b.banner][1]} ·{" "}
                            {b.claimed === undefined
                              ? w.map[b.at].name
                              : b.claimed === 0
                                ? "Yours"
                                : "Rival"}
                          </button>
                        ))}
                    </details>
                  )}
                  <Ledger w={w} s={page === -1 ? 0 : 1} />
                </>
              ) : (
                <Venue
                  {...{ w, edit }}
                  i={page}
                  locate={(id) => {
                    show(undefined);
                    locate(id);
                  }}
                />
              )}
            </div>
          </div>
        </Window>
      )}
    </>
  );
}
