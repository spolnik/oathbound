import {
  newCampaign,
  formats,
  type CampaignScale,
  type EpicVictory,
} from "./grandKingdoms";
import { courtCost } from "./wonders";
import { DisplayOptions } from "../DisplayOptions";
import { campaignFor, claims } from "./counterclaim";
import { choices } from "./reign";
import { SecondReign, summaryOf } from "./SecondReign";
import { geographies, geography, readCode, type Geography } from "./epic";
import { DynastyBook, DynastyStart } from "./DynastyBook";
import { carryStory, dynasty, type Gift } from "./dynasty";
import { ashBrief } from "./cinder";
import { inherit, treaties } from "./relief";
import { ArchivesPanel } from "./ArchivesPanel";
import type { Bookmark } from "./archives";
import { useState } from "react";
import {
  Archive,
  ArrowLeft,
  BookOpen,
  Compass,
  ChevronRight,
  Castle,
  Landmark,
  Crown,
  Flag,
  Settings2,
  Swords,
  X,
} from "lucide-react";
import { chapters, names, numerals, scenery } from "../game";
import { Face } from "../ui";
import { campaign } from "./realms";
import { banners, houses, native, readSociety, type House } from "./economy";
import { MapSeed } from "./Underkeep";
import { Banners } from "./RealmCouncil";
import { charterWar } from "./renown";
import { startWorld, type World, type Chronicle } from "./world";
import { project } from "./town";
import { RegionEnding } from "./Epilogue";
import "./campaign-map.css";

const coordinates = [
  [20, 59],
  [23, 27],
  [55, 19],
  [49, 68],
  [82, 33],
  [78, 72],
];
export function remember(
  book: Chronicle,
  w: World,
  archive = false,
): Chronicle {
  const old = book.games[w.chapter];
  const next = {
    ...book,
    last: w.chapter,
    playedAt: Date.now(),
    games: { ...book.games, [w.chapter]: w },
  };
  if (archive && old)
    next.archives = [
      { name: chapters[w.chapter], world: old, time: Date.now() },
      ...(book.archives ?? []),
    ];
  return next;
}
export function Dispatch({ w }: { w: World }) {
  const p = w.sides[0];
  return (
    <div className="royalDispatch">
      <span>
        <Flag size={14} />
        {w.log[0]}
      </span>
      {p.work && (
        <span>
          {project(p, p.work.id).name} · {Math.max(0, p.work.ready - w.day)}{" "}
          days left
        </span>
      )}
      {w.pending ? (
        <span>
          <Swords size={14} />
          Battle awaiting orders
        </span>
      ) : w.scouts && w.scouts.day >= w.day - 2 ? (
        <span>
          <Swords size={14} />
          {w.scouts.intent}
        </span>
      ) : (
        <span>
          {names[campaignFor(w).enemy]} · {w.sides[1].wins} victories
        </span>
      )}
    </div>
  );
}

export function CampaignMap({
  book,
  leave,
  open,
  gallery,
  adventures,
  library,
  browse,
  initial,
  addBookmark,
}: {
  addBookmark: (entry: Bookmark) => void;
  book: Chronicle;
  leave: () => void;
  open: (s: Chronicle, i: number) => void;
  gallery: () => void;
  adventures: () => void;
  library: boolean;
  browse: (open: boolean) => void;
  initial?: number;
}) {
  const [scale, resize] = useState<CampaignScale>("grand");
  const [victory, setVictory] = useState<EpicVictory>("keeps");
  const [difficulty, setDifficulty] = useState(false);
  const [unified, combine] = useState(false);
  const [id, select] = useState(initial ?? book.last ?? 0);
  const w = book.games[id],
    c = campaignFor(w ?? { chapter: id }),
    record = book.records[id];
  const [custom, configure] = useState(false),
    [archive, show] = useState(false);
  const [house, setHouse] = useState<House>(native(id)),
    [opponent, setOpponent] = useState<House>(),
    [count, setCount] = useState(2),
    [seed, setSeed] = useState(""),
    [grand, setGrand] = useState(false),
    [epic, setEpic] = useState<Geography>(),
    [contest, setContest] = useState(true),
    [codeHint, hint] = useState(""),
    [hard, veteran] = useState(false);
  const [rules, setRules] = useState(() => choices());
  const [legacy, carry] = useState(true);
  const [gift, setGift] = useState<Gift>();
  const [captain, lead] = useState(c.team[0]);
  const options = dynasty(book, (id + campaign.length - 1) % campaign.length);
  const selectedCampaign = campaignFor({ chapter: id, reign: rules });
  const witness = !rules.rival && id === 1 && grand ? book.treaty : undefined;
  const [confirm, replace] = useState<World>();
  function setup(id: number, letter?: Gift) {
    const w = book.games[id];
    select(id);
    setGift(letter);
    lead(campaign[id].team[0]);
    carry(!letter);
    setHouse(
      w && !(letter && w.mandate) ? readSociety(w, 0).house : native(id),
    );
    setOpponent(w && !letter ? readSociety(w, 1).house : undefined);
    setSeed(w?.seed ?? "");
    setCount(w?.sides.length ?? 2);
    setRules(choices(book.records[id] && !letter ? w?.reign : undefined));
    setGrand(w?.grand ?? !!letter);
    combine(!!w?.renown);
    setEpic(w?.epic);
    setContest(w?.epic ? !!w.marches : true);
    hint("");
    veteran(w?.veteran ?? false);
    configure(true);
  }
  function begin(world: World, restore = false) {
    if (!restore) {
      world.seenScenes = [];
      const source = !world.mandate && custom && gift && options.get(gift);
      if (source) carryStory(world, source, captain);
      if (
        !world.mandate &&
        world.grand &&
        world.chapter === 1 &&
        (!custom || legacy) &&
        book.treaty
      )
        inherit(world, book.treaty);
    }
    configure(false);
    if (
      book.games[world.chapter] &&
      (book.games[world.chapter].winner === undefined ||
        book.games[world.chapter].road?.terms === "unsigned")
    )
      replace(world);
    else open(remember(book, world, true), world.chapter);
  }
  const play = () => {
    if (!w)
      return begin(newCampaign(id, scale, difficulty, undefined, victory));
    if (w.winner === undefined || w.road?.terms === "unsigned")
      return open(remember(book, w), id);
    const replay = startWorld(
      id,
      !!w.veteran,
      !!record,
      readSociety(w, 0).house,
      w.seed ?? "",
      w.sides.length,
      !!w.grand,
      w.epic,
      !!w.marches,
      w.reign,
      readSociety(w, 1).house,
    );
    begin(w.renown ? charterWar(replay) : replay);
  };
  return (
    <main className="kingdomList sixRealms">
      <nav>
        <button onClick={leave}>
          <ArrowLeft size={17} /> Main menu
        </button>
        <strong>Kingdoms</strong>
        <div>
          <DisplayOptions compact />
          <button onClick={adventures} className="taleLink">
            <Compass size={17} />
            Short adventures
          </button>
          <button onClick={() => browse(true)}>
            <Crown size={16} /> Dynasty
          </button>
          <button onClick={() => show(true)}>
            <Archive size={16} /> Archives
          </button>
          <button onClick={gallery}>
            <BookOpen size={16} /> Gallery
          </button>
        </div>
      </nav>
      <div className="realmSurface">
        <section className="paintedRealms" aria-label="Select a realm">
          {campaign.map((realm, i) => (
            <button
              key={i}
              style={{
                left: coordinates[i][0] + "%",
                top: coordinates[i][1] + "%",
              }}
              aria-pressed={i === id}
              aria-label={chapters[i]}
              onClick={() => select(i)}
            >
              <span>{numerals[i]}</span>
              <b>{realm.homeland}</b>
              {book.games[i] && (
                <em>
                  {book.games[i].winner === undefined
                    ? "Day " + book.games[i].day
                    : book.games[i].winner === 0
                      ? "Victory"
                      : "Defeat"}
                </em>
              )}
            </button>
          ))}
        </section>
        <aside className="realmBrief" key={id}>
          <div
            className="realmBanner"
            style={{
              backgroundImage:
                "linear-gradient(transparent 25%,#0a1119),url(/" +
                scenery[id] +
                ".webp)",
            }}
          >
            <small>
              Chapter {numerals[id]} · {c.homeland}
            </small>
            <h1>{chapters[id]}</h1>
          </div>
          <div className="realmBriefBody">
            <p>{w?.cinder ? ashBrief : c.story}</p>
            <div className="claimant">
              <Face id={c.enemy} />
              <span>
                <small>Rival · {c.citadel}</small>
                <b>{names[c.enemy]}</b>
              </span>
            </div>
            {w ? (
              w.winner === undefined ? (
                <Dispatch w={w} />
              ) : (
                <div className="campaignExpect">
                  {houses[readSociety(w, 0).house].name} ·{" "}
                  {w.veteran ? "Veteran" : "Normal"} ·{" "}
                  {w.epic
                    ? "Epic"
                    : w.grand
                      ? "Grand"
                      : w.renown
                        ? "Wars of Renown"
                        : "Classic"}
                </div>
              )
            ) : (
              <div className="bannerOptions">
                <label>
                  Campaign
                  <select
                    aria-label="Campaign size"
                    value={scale}
                    onChange={(e) => resize(e.target.value as CampaignScale)}
                  >
                    {Object.entries(formats).map(([key, [title]]) => (
                      <option key={key} value={key}>
                        {title}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Difficulty
                  <select
                    aria-label="Difficulty"
                    value={difficulty ? "veteran" : "normal"}
                    onChange={(e) =>
                      setDifficulty(e.target.value === "veteran")
                    }
                  >
                    <option value="normal">Normal</option>
                    <option value="veteran">Veteran</option>
                  </select>
                </label>
                {scale === "epic" ? (
                  <>
                    <div
                      className="epicChoice"
                      role="group"
                      aria-label="Alternate victory"
                    >
                      <button
                        aria-pressed={victory === "keeps"}
                        onClick={() => setVictory("keeps")}
                      >
                        <Castle size={16} /> Frontier keeps
                      </button>
                      <button
                        aria-pressed={victory === "story"}
                        onClick={() => setVictory("story")}
                      >
                        <Landmark size={16} /> River wonder
                      </button>
                    </div>
                    <span aria-live="polite">
                      {formats[scale][1]}
                      <br />
                      {victory === "keeps"
                        ? "Win the campaign or unlock Royal Dominion and hold four frontier keeps for three dawns."
                        : `Win the campaign or supply a river wonder for seven dawns. Independent courts can race you from day ${courtCost.day}.`}
                    </span>
                  </>
                ) : (
                  <span>{formats[scale][1]}</span>
                )}
              </div>
            )}
            {w?.reign && <p>Second Reign · {summaryOf(w.reign)}</p>}
            {record && (
              <div className="honours">
                <Crown size={16} /> {record.honours?.join(" · ")} · Best{" "}
                {record.best}d
              </div>
            )}
            {w?.winner !== undefined && <RegionEnding key={id} w={w} />}
            <button className="primary" onClick={play}>
              {w
                ? w.road?.terms === "unsigned"
                  ? "Negotiate peace"
                  : w.winner === undefined
                    ? "Resume · Day " + w.day
                    : "Play again"
                : "Begin campaign"}{" "}
              <ChevronRight size={18} />
            </button>
            <button className="link" onClick={() => setup(id)}>
              <Settings2 size={16} />
              {w ? "New run" : "Customize"}
            </button>
          </div>
        </aside>
      </div>
      {library && (
        <DynastyBook
          book={book}
          initial={id}
          close={() => browse(false)}
          choose={(i, k) => {
            browse(false);
            if (k) setup(i, k);
            else select(i);
          }}
        />
      )}
      {custom && (
        <div className="veil">
          <section
            role="dialog"
            aria-label="Customize campaign"
            className="panel royalIntro"
            data-epic={epic}
          >
            <button
              className="royalClose"
              aria-label="Cancel"
              onClick={() => configure(false)}
            >
              <X />
            </button>
            <small>New campaign</small>
            <h2>{chapters[id]}</h2>
            {record && (
              <SecondReign
                chapter={id}
                rules={rules}
                count={count}
                apply={(r) => {
                  if (!!r.rival !== !!rules.rival) {
                    setHouse(native(id, r.rival ? 1 : 0));
                    setOpponent(undefined);
                  }
                  if (r.rival) setGift(undefined);
                  setRules(r);
                  if (r.ally !== undefined) setCount((n) => Math.max(4, n));
                }}
              />
            )}
            <Banners house={house} set={setHouse} />
            <label className="courtCount">
              Rival faction
              <select
                aria-label="Rival faction"
                value={opponent ?? ""}
                onChange={(e) =>
                  setOpponent(banners.find((key) => key === e.target.value))
                }
              >
                <option value="">
                  Local · {houses[native(id, rules.rival ? 0 : 1)].name}
                </option>
                {banners.map((key) => (
                  <option key={key} value={key}>
                    {houses[key].name}
                  </option>
                ))}
              </select>
            </label>
            <label className="courtCount">
              Map size
              <select
                aria-label="Map size"
                value={epic ? "epic" : grand ? "grand" : "classic"}
                onChange={(e) => {
                  setGrand(e.target.value !== "classic");
                  setEpic(e.target.value === "epic" ? "downs" : undefined);
                  hint("");
                }}
              >
                <option value="classic">Classic · 45 sites</option>
                <option value="grand">
                  {rules.rival
                    ? "Grand · " + claims[id].title + " · 135 sites"
                    : id === 1
                      ? "Grand · The buried bell · 135 sites"
                      : id === 2
                        ? "Grand · The last crossing · 135 sites"
                        : id === 3
                          ? "Grand · The exiled houses · 135 sites"
                          : id === 4
                            ? "Grand · The deep rails · 135 sites"
                            : id === 5
                              ? "Grand · Dragon bonds · 135 sites"
                              : "Grand · 135 sites"}
                </option>
                <option value="epic">Epic · 14 regions · 247 sites</option>
              </select>
            </label>
            {(grand || count === 2) && !rules.rival && (
              <label className="unifiedRules">
                <input
                  type="checkbox"
                  checked={unified}
                  onChange={(e) => combine(e.target.checked)}
                />{" "}
                {grand ? "Grand Kingdoms" : "Wars of Renown"} · Reputation
                borders, adventures, Tower, Arena and Underkeep
              </label>
            )}
            {epic && (
              <>
                <label className="courtCount">
                  Geography
                  <select
                    aria-label="Geography"
                    value={epic}
                    onChange={(e) => {
                      if (geography(e.target.value)) setEpic(e.target.value);
                    }}
                  >
                    {Object.entries(geographies).map(([v, [name]]) => (
                      <option key={v} value={v}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="epicTip">{geographies[epic][1]}</p>
                <label className="courtCount">
                  Victory
                  <select
                    aria-label="Victory"
                    value={contest ? "keeps" : "story"}
                    onChange={(e) => setContest(e.target.value === "keeps")}
                  >
                    <option value="keeps">Campaign or four keeps</option>
                    <option value="story">Campaign or river wonder</option>
                  </select>
                </label>
                {contest && (
                  <p className="epicTip">
                    Any kingdom can win by holding four of six frontier keeps
                    for three consecutive dawns. Independent courts need 12
                    victories and their capital.
                  </p>
                )}
              </>
            )}
            <MapSeed
              seed={seed}
              set={(s) => {
                setSeed(s);
                hint("");
              }}
              paste={(s) => {
                const data = readCode(s);
                if (!data) return false;
                if (id !== data.chapter) {
                  hint(
                    "Open " + chapters[data.chapter] + " to use this map code.",
                  );
                  return true;
                }
                setGrand(true);
                setEpic(data.epic);
                setContest(data.contest);
                setSeed(data.seed);
                setCount(data.count);
                if (data.count < 4 && rules.ally !== undefined) {
                  setRules({ ...rules, ally: undefined });
                  hint(
                    "Map restored. Fewer than four kingdoms clears your starting alliance.",
                  );
                } else hint("Epic map settings restored.");
                return true;
              }}
            />
            {codeHint && (
              <p role="status" className="epicTip">
                {codeHint}
              </p>
            )}
            <label className="courtCount">
              Kingdoms on the map
              <select
                aria-label="Kingdoms on the map"
                value={count}
                onChange={(e) => setCount(+e.target.value)}
              >
                {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option
                    key={n}
                    value={n}
                    disabled={n < 4 && rules.ally !== undefined}
                  >
                    {n} · {n === 2 ? "Duel" : "Diplomacy"}
                  </option>
                ))}
              </select>
            </label>
            {(!epic || !contest) && !rules.rival && (grand || count === 2) && (
              <p className="epicTip">
                Wonder victory ·{" "}
                {grand && count > 2 ? "Any ruler" : "Either crown"} can win by
                holding a river estate for{" "}
                {grand ? "seven supplied dawns" : "seven turns"}. See Realm for
                your faction’s wonder.
              </p>
            )}
            {(record || (unified && (grand || count === 2))) && (
              <label>
                <input
                  type="checkbox"
                  checked={hard}
                  onChange={(e) => veteran(e.target.checked)}
                />{" "}
                Veteran · stronger guards and a relentless rival
              </label>
            )}
            {!rules.rival && (
              <DynastyStart
                options={options}
                gift={gift}
                setGift={(k) => {
                  setGift(k);
                  carry(!k);
                }}
                captain={captain}
                lead={lead}
                id={id}
              />
            )}
            {witness && !gift && (
              <label>
                <input
                  type="checkbox"
                  checked={legacy}
                  onChange={(e) => carry(e.target.checked)}
                />{" "}
                {treaties[witness].honour} ·{" "}
                {witness === "wardens"
                  ? "Darius joins the reserve"
                  : "Rowan joins the reserve and scouts two ruins"}
              </label>
            )}
            <div className="faces">
              {witness && !gift && legacy && <Face id={treaties[witness].id} />}
              {!gift &&
                selectedCampaign.team.map((i) => <Face key={i} id={i} />)}
              {record && <Face id={rules.ruler ?? c.bonus} />}
            </div>
            <button
              className="primary"
              onClick={() => {
                const run = startWorld(
                  id,
                  hard,
                  !!record,
                  house,
                  seed.trim(),
                  count,
                  grand,
                  epic,
                  contest,
                  rules,
                  opponent,
                );
                begin(
                  (grand || count === 2) && unified && !rules.rival
                    ? charterWar(run)
                    : run,
                );
              }}
            >
              Raise the banner
            </button>
          </section>
        </div>
      )}
      {archive && (
        <ArchivesPanel
          w={w}
          book={book}
          save={addBookmark}
          close={() => show(false)}
          open={(world) => {
            show(false);
            begin(world, true);
          }}
        />
      )}
      {confirm && (
        <div className="veil">
          <section
            className="panel royalIntro"
            role="alertdialog"
            aria-label="Archive current campaign"
          >
            <h2>{chapters[confirm.chapter]}</h2>
            <p>
              Save day {book.games[confirm.chapter].day} in Archives and switch
              to the new run? You can return to this campaign later.
            </p>
            <button
              className="primary"
              onClick={() =>
                open(remember(book, confirm, true), confirm.chapter)
              }
            >
              Archive and continue
            </button>
            <button className="link" onClick={() => replace(undefined)}>
              Cancel
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
