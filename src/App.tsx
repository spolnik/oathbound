import { Party } from "./Party";
import { Report } from "./Report";
import { SettingsPanel } from "./Settings";
import { useState, useRef, useEffect } from "react";

import {
  Map,
  Users,
  Shield,
  Sparkles,
  BookOpen,
  Settings,
  X,
  Castle,
  Flame,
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
import { createBattle, type LiveBattle, type Fight } from "./combat";
import { Battle } from "./Battle";

const pages = [
  "Campaign",
  "Tower",
  "Dragon",
  "Knights",
  "Armory",
  "Summon",
  "Gallery",
] as const;
type Page = (typeof pages)[number];
const icons = {
  Campaign: Map,
  Tower: Castle,
  Dragon: Flame,
  Knights: Users,
  Armory: Shield,
  Summon: Sparkles,
  Gallery: BookOpen,
};
const gameMode = (page: Page): Mode =>
  page === "Tower" || page === "Dragon" ? page : "Campaign";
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
  const [settings, show] = useState(false);
  const [item, selectItem] = useState("");
  const [stage, select] = useState(frontier(initial, "Campaign"));
  const mode = gameMode(page);
  const d = save.difficulty ?? 0;
  const { title, chapter } = encounter(save, mode, stage);
  function navigate(i: Page, data = save) {
    go(i);
    select(frontier(data, gameMode(i)));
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
    first: boolean;
    earned: number[];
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
    if (fight.won)
      update((s) => {
        earned = victory(s, mode, stage);
      });
    end({ fight, first: stage === progress(save, mode), earned });
    start(undefined);
  }
  function openItem(id: string) {
    selectItem(id);
    select(frontier(save, "Campaign"));
    go("Armory");
    end(undefined);
  }
  const gains = bounty(stage, !!result?.first, d);
  const last = stage === limit(mode) - 1;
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
        (page !== mode || fight ? "dim" : "")
      }
      style={
        {
          backgroundImage: "url(/" + scenery[chapter] + ".webp)",
          "--scene": "url(/" + scenery[chapter] + ".webp)",
        } as React.CSSProperties
      }
    >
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
                  className={page === p ? "current" : ""}
                  aria-current={page === p ? "page" : undefined}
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
        {page === "Dragon" && fight ? null : page === mode ? (
          <Campaign
            {...{ save, stage, select, mode, difficulty, control }}
            battle={() => start(createBattle(save, stage, Math.random, mode))}
            edit={edit}
          />
        ) : page === "Knights" || page === "Armory" ? (
          <Company
            {...{ save, update, knight, choose }}
            inventory={page === "Armory"}
            open={(gear) => go(gear ? "Armory" : "Knights")}
            initial={item}
            play={() => navigate("Dragon")}
          />
        ) : page === "Summon" ? (
          <Summon {...{ save, update }} />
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
              · {title}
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
                    <Item g={save.gear[0]} />
                    View in armory
                  </button>
                )}
                {mode !== "Campaign" && last && result.first && !hard && (
                  <strong>Hard {mode} unlocked</strong>
                )}
                <div className="xpReport">
                  {save.team.map((id, i) => (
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
                Train in Knights, earn XP in Campaign or hunt the Dragon for
                gear.
              </p>
            )}
            <button
              className="primary"
              onClick={() => {
                end(undefined);
                if (unlock) difficulty(d + 1);
                else if (result.fight.won && !last) select(stage + 1);
              }}
            >
              {unlock
                ? "Begin " + difficulties[d + 1]
                : result.fight.won && !last
                  ? mode === "Campaign"
                    ? "Next stage"
                    : mode === "Tower"
                      ? "Next floor"
                      : "Next hunt"
                  : "Back to map"}
            </button>
            <button
              className="link"
              onClick={() => {
                end(undefined);
                start(createBattle(save, stage, Math.random, mode));
              }}
            >
              Fight again
            </button>
          </div>
        </div>
      )}
      {settings && (
        <SettingsPanel
          home={home}
          save={save}
          close={() => show(false)}
          restore={(data) => {
            update((s) => Object.assign(s, withReserves(data)));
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
