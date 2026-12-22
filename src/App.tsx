import { RecipeFind } from "./RuneBench";
import type { Pattern } from "./runework";
import { stones } from "./builds";
import { VersionNotice } from "./VersionNotice";
import { Journey } from "./Journey";
import { Dungeons } from "./Dungeons";
import { dungeon, dungeonOre, type Dungeon } from "./modes";
import { settle, prize } from "./expedition";
import { Mountain, Compass } from "lucide-react";
import "./adventure.css";
import { Party } from "./Party";
import { Treasure } from "./kingdom/TreasureCard";
import { Report } from "./Report";
import { SettingsPanel } from "./Settings";
import { useState, useRef, useEffect } from "react";

import {
  Map,
  Users,
  Sparkles,
  BookOpen,
  Settings,
  X,
  Castle,
} from "lucide-react";
import "@fontsource/cinzel/latin-600.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "./style.css";
import "./progression.css";
import {
  scenery,
  changeDifficulty,
  difficulties,
  knightLevel,
  names,
  unlocked,
  withReserves,
  type Save,
  bounty,
} from "./game";
import {
  chooseTrial,
  hardTrial,
  hardUnlocked,
  encounter,
  limit,
  progress,
  frontier,
  gems,
  victory,
  type Mode,
} from "./modes";
import { persist } from "./storage";
import { Currency, Item, type Update } from "./ui";
import { Campaign } from "./Campaign";
import { Gallery } from "./Gallery";
import { Company } from "./Company";
import { Summon } from "./Collection";
import { useAutoBattle } from "./AutoBattle";
import { adventureBattle } from "./adventureTactics";
import { type LiveBattle, type Fight } from "./combat";
import { Battle } from "./Battle";

const pages = [
  "Campaign",
  "Tower",
  "Dungeons",
  "Expedition",
  "Knights",
  "Summon",
  "Gallery",
] as const;
type Page = (typeof pages)[number] | "Dragon";
const icons = {
  Campaign: Map,
  Tower: Castle,
  Dungeons: Mountain,
  Expedition: Compass,
  Knights: Users,
  Summon: Sparkles,
  Gallery: BookOpen,
};
const gameMode = (page: Page): Mode =>
  page === "Tower" || page === "Dragon" || page === "Expedition"
    ? page
    : "Campaign";
export function App({
  initial,
  home,
}: {
  initial: Save;
  home: () => Promise<void>;
}) {
  const screen = useRef<HTMLDivElement>(null);
  const [save, set] = useState(() => withReserves(initial));
  const [knight, choose] = useState(initial.team[0]);
  const [slot, edit] = useState<number>();
  const [error, warn] = useState("");
  const [page, go] = useState<Page>("Campaign");
  const activeTab = page === "Dragon" ? "Dungeons" : page;
  const [inventory, openGear] = useState(false);
  const [settings, show] = useState(false);
  const [item, selectItem] = useState("");
  const [stage, select] = useState(frontier(initial, "Campaign"));
  const [hall, changeHall] = useState<Dungeon>("Cathedral");
  const mode = page === "Dungeons" ? hall : gameMode(page);
  const d = save.difficulty ?? 0;
  const { title, chapter } = encounter(save, mode, stage);
  function navigate(i: Page, data = save) {
    go(i);
    openGear(false);
    select(frontier(data, i === "Dungeons" ? hall : gameMode(i)));
    selectItem("");
  }
  const hard = hardTrial(save, mode);
  function difficulty(index: number) {
    if (mode !== "Campaign") {
      if (index === 1 && !hardUnlocked(save, mode)) return;
      const next = { ...save };
      chooseTrial(next, mode, index === 1);
      update((s) => chooseTrial(s, mode, index === 1));
      select(frontier(next, mode));
      return;
    }
    if (!unlocked(save, index)) return;
    update((s) => changeDifficulty(s, index));
    select(frontier({ ...save, difficulty: index }, "Campaign"));
  }
  const control = useAutoBattle();
  const [fight, start] = useState<LiveBattle>();
  const [result, end] = useState<{
    fight: Fight;
    title: string;
    first: boolean;
    earned: number[];
    bonus?: string[];
    recipes?: Pattern[];
    skillGem?: string;
  }>();
  useEffect(() => {
    screen.current?.scrollTo(0, 0);
  }, [page, stage]);
  const update: Update = (fn) => {
    const next = structuredClone(save);
    fn(next);
    set(next);
    persist(next).catch((e) => warn(e.message || "Storage unavailable"));
  };
  function finish() {
    if (!fight) return;
    let earned: number[] = [];
    let recipes: Pattern[] | undefined;
    let bonus: string[] | undefined, skillGem: string | undefined;
    if (mode === "Expedition") {
      const last = fight.frames.at(-1)!;
      update((s) => {
        earned = settle(
          s,
          stage,
          fight.won,
          last.hp,
          fight.units.map((u) => u.hp),
          fight.spent,
        );
      });
    } else if (fight.won)
      update((s) => {
        earned = victory(s, mode, stage);
        recipes = s.runeBook?.filter((k) => !save.runeBook?.includes(k));
        const gem = s.builds?.stones.at(-1);
        if (gem && gem.kind >= 3 && gem.key !== save.builds?.stones.at(-1)?.key)
          skillGem = stones[gem.kind][0];
        bonus = s.gear
          .slice(1, s.gear.length - save.gear.length)
          .map((g) => g.id);
      });
    end({
      fight,
      title,
      bonus,
      skillGem,
      recipes,
      first: stage === progress(save, mode),
      earned,
    });
    start(undefined);
  }
  function openItem(id: string) {
    selectItem(id);
    select(frontier(save, "Campaign"));
    openGear(true);
    go("Knights");
    end(undefined);
  }
  const travel = {
    save,
    control,
    update,
    edit,
    battle: (lane: number) => {
      select(lane);
      start(adventureBattle(save, lane, Math.random, mode));
    },
  };
  const gains = bounty(stage, !!result?.first, d);
  const journey = mode === "Expedition";
  const last = journey ? !save.run : stage === limit(mode) - 1;
  const unlock =
    mode === "Campaign" &&
    last &&
    result?.first &&
    result.fight.won &&
    d < 2 &&
    (save.legacyUnlock ?? 0) <= d;
  return (
    <div
      ref={screen}
      className={
        "game " +
        (hard ? (mode === "Tower" ? "hardTower " : "blackDragon ") : "") +
        ((page !== mode && page !== "Dungeons") || fight ? "dim" : "")
      }
      style={
        {
          ...(page === "Dungeons" || journey
            ? { backgroundSize: "cover", backgroundPosition: "center" }
            : {}),
          backgroundImage: "url(/" + scenery[chapter] + ".webp)",
          "--scene": "url(/" + scenery[chapter] + ".webp)",
        } as React.CSSProperties
      }
    >
      {!fight && !result && slot === undefined && !settings && !error && (
        <VersionNotice />
      )}
      <div inert={!!(fight || result || settings || slot !== undefined)}>
        <header>
          <div className="brand">
            <img src="/crest.svg" alt="" />
            Oathbound
          </div>
          <nav>
            {pages.map((p) => {
              const Symbol = icons[p];
              return (
                <button
                  key={p}
                  title={p}
                  className={activeTab === p ? "current" : ""}
                  aria-current={activeTab === p ? "page" : undefined}
                  onClick={() => {
                    navigate(p);
                  }}
                >
                  <Symbol />
                  {p}
                </button>
              );
            })}
          </nav>
          <div className="resources">
            <Currency id={6} n={save.gold} />
            <Currency id={7} n={save.shards} />
            <button aria-label="Settings" onClick={() => show(true)}>
              <Settings />
            </button>
          </div>
        </header>
        {page === "Dungeons" ? (
          <Dungeons
            {...travel}
            mode={hall}
            change={(m) => {
              if (m === "Dragon") navigate(m);
              else {
                changeHall(m);
                select(frontier(save, m));
              }
            }}
            stage={stage}
            select={select}
          />
        ) : page === "Expedition" ? (
          <Journey {...travel} lane={stage} select={select} />
        ) : page === "Dragon" && fight ? null : page === mode ? (
          <Campaign
            {...{ save, stage, select, mode, difficulty, control, update }}
            backToDungeons={() => navigate("Dungeons")}
            battle={() =>
              start(adventureBattle(save, stage, Math.random, mode))
            }
            edit={edit}
          />
        ) : page === "Knights" ? (
          <Company
            {...{ save, update, knight, choose }}
            inventory={inventory}
            open={openGear}
            initial={item}
            play={() => navigate("Dragon")}
          />
        ) : page === "Summon" ? (
          <Summon
            {...{ save, update }}
            inspect={(id) => {
              choose(id);
              go("Knights");
            }}
          />
        ) : (
          <Gallery
            save={save}
            inspect={(id) => {
              choose(id);
              go("Knights");
            }}
          />
        )}
      </div>
      {slot !== undefined && (
        <Party
          save={save}
          initial={slot}
          close={() => edit(undefined)}
          apply={(team) => {
            if (team !== save.team)
              update((s) => {
                s.team = team;
              });
            edit(undefined);
          }}
        />
      )}
      {fight && (
        <Battle {...{ fight, stage, finish, mode, title, chapter, control }} />
      )}
      {result && (
        <div className="veil">
          <div
            className="panel detail result"
            role="dialog"
            aria-label="Battle results"
            onKeyDown={(e) => {
              if (e.key === "Escape") end(undefined);
            }}
          >
            <button
              autoFocus
              className="closeResult"
              aria-label="Close battle results"
              title="Return to map"
              onClick={() => end(undefined)}
            >
              <X size={21} />
            </button>
            <small>
              {mode === "Campaign"
                ? difficulties[d]
                : (hard ? "Hard " : "") + mode}{" "}
              · {result.title}
            </small>
            <h1>{result.fight.won ? "Victory" : "Defeat"}</h1>
            <Report fight={result.fight} />
            {result.fight.won ? (
              <>
                {mode === "Campaign" ? (
                  <div className="actions">
                    <Currency id={6} n={gains.gold} />
                    {unlock && <strong>{difficulties[d + 1]} unlocked</strong>}
                  </div>
                ) : journey ? (
                  <p>
                    {last
                      ? "Expedition complete · " + prize
                      : save.run?.pending
                        ? "Crossing secured · Choose a blessing on the map"
                        : "Crossing secured"}
                  </p>
                ) : mode === "Tower" ? (
                  <div className="actions">
                    <Currency id={7} n={gems(stage, result.first, hard)} /> Gems{" "}
                    {last && "· Tower complete"}
                  </div>
                ) : (
                  <button
                    className="prize"
                    onClick={() => openItem(save.gear[0].id)}
                  >
                    <Item g={save.gear[0]} />+{dungeonOre(mode, stage)} ore ·
                    View in Knights
                  </button>
                )}
                {result.recipes?.map((pattern) => (
                  <RecipeFind key={pattern} pattern={pattern} />
                ))}
                {result.skillGem && (
                  <p className="warGain">
                    ◆ {result.skillGem} · Rare skill gem · Socket in Mastery
                  </p>
                )}
                {result.bonus &&
                  save.gear
                    .filter((g) => result.bonus?.includes(g.id))
                    .map((g) => (
                      <Treasure key={g.id} g={g} save={save} update={update} />
                    ))}
                {(mode === "Dragon" || mode === "Tower") &&
                  last &&
                  result.first &&
                  !hard && <strong>Hard {mode} unlocked</strong>}
                <div className="xpReport">
                  {result.fight.ids.slice(0, 4).map((id, i) => (
                    <div key={id}>
                      {names[id]}
                      <strong>
                        {result.earned[i]
                          ? "+" + result.earned[i] + " XP"
                          : "MAX"}
                      </strong>
                      Lv. {knightLevel(save, id)}
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p>
                {journey
                  ? "Expedition lost. The party returns home without its blessings."
                  : "Train in Knights, earn XP in Campaign or hunt the Dragon for gear."}
              </p>
            )}
            <button
              className="primary"
              onClick={() => {
                end(undefined);
                if (journey) select(0);
                else if (unlock) difficulty(d + 1);
                else if (result.fight.won && !last) select(stage + 1);
              }}
            >
              {journey
                ? last
                  ? "Return home"
                  : save.run?.pending
                    ? "Choose blessing"
                    : "Return to route"
                : unlock
                  ? "Begin " + difficulties[d + 1]
                  : result.fight.won && !last
                    ? mode === "Campaign"
                      ? "Next stage"
                      : mode === "Tower"
                        ? "Next floor"
                        : mode === "Dragon"
                          ? "Next hunt"
                          : "Next depth"
                    : "Back to map"}
            </button>
            {!journey && (
              <button
                className="link"
                onClick={() => {
                  end(undefined);
                  start(adventureBattle(save, stage, Math.random, mode));
                }}
              >
                Fight again
              </button>
            )}
          </div>
        </div>
      )}
      {settings && (
        <SettingsPanel
          home={home}
          save={save}
          close={() => show(false)}
          restore={(data) => {
            update((s) => {
              for (const key of Object.keys(s)) Reflect.deleteProperty(s, key);
              Object.assign(s, withReserves(data));
            });
            choose(data.team[0]);
            navigate("Campaign", data);
            show(false);
          }}
        />
      )}
      {error && (
        <div role="alert">
          Save failed. {error} Export your progress in Settings.
        </div>
      )}
    </div>
  );
}
