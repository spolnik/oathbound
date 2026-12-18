import { Party } from "./Party";
import { Report } from "./Report";
import { SettingsPanel } from "./Settings";
import { useState, useRef, useEffect } from "react";

import { Map, Users, Shield, Sparkles, BookOpen, Settings } from "lucide-react";
import "@fontsource/cinzel/latin-600.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "./style.css";
import {
  stages,
  scenery,
  reward,
  withReserves,
  type Save,
  bounty,
} from "./game";
import { persist } from "./storage";
import { Currency, Item, type Update } from "./ui";
import { Campaign } from "./Campaign";
import { Gallery } from "./Gallery";
import { Company } from "./Company";
import { Summon } from "./Collection";
import { simulate } from "./combat";
import { Battle } from "./Battle";

const pages = ["Campaign", "Knights", "Armory", "Summon", "Gallery"];
const icons = [Map, Users, Shield, Sparkles, BookOpen];
export function App({ initial }: { initial: Save }) {
  const screen = useRef<HTMLDivElement>(null);
  const [save, set] = useState(() => withReserves(initial));
  const [knight, choose] = useState(initial.team[0]);
  const [slot, edit] = useState<number>();
  const [error, warn] = useState("");
  const [page, go] = useState(0);
  const [settings, show] = useState(false);
  const [item, selectItem] = useState("");
  const [stage, select] = useState(
    Math.min(initial.cleared, stages.length - 1),
  );
  const [fight, start] = useState<ReturnType<typeof simulate>>();
  const [result, end] = useState<{
    fight: ReturnType<typeof simulate>;
    first: boolean;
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
    if (fight.won) update((s) => reward(s, stage));
    end({ fight, first: stage === save.cleared });
    start(undefined);
  }
  function openItem(id: string) {
    selectItem(id);
    go(2);
    end(undefined);
  }
  const gains = bounty(stage, !!result?.first);
  return (
    <div
      ref={screen}
      className={"game " + (page || fight ? "dim" : "")}
      style={
        {
          backgroundImage: "url(/" + scenery[Math.floor(stage / 5)] + ".webp)",
          "--scene": "url(/" + scenery[Math.floor(stage / 5)] + ".webp)",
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
            {pages.map((p, i) => {
              const Symbol = icons[i];
              return (
                <button
                  key={p}
                  className={page === i ? "current" : ""}
                  aria-current={page === i ? "page" : undefined}
                  onClick={() => {
                    go(i);
                    selectItem("");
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
        {page === 0 ? (
          <Campaign
            {...{ save, stage, select }}
            battle={() => start(simulate(save, stage))}
            edit={edit}
          />
        ) : page === 1 || page === 2 ? (
          <Company
            {...{ save, update, knight, choose }}
            inventory={page === 2}
            open={(gear) => go(gear ? 2 : 1)}
            initial={item}
            play={() => go(0)}
          />
        ) : page === 3 ? (
          <Summon {...{ save, update }} />
        ) : (
          <Gallery
            save={save}
            inspect={(id) => {
              choose(id);
              go(1);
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
      {fight && <Battle {...{ fight, stage, finish }} />}
      {result && (
        <div className="veil">
          <div className="panel detail result">
            <small>{stages[stage]}</small>
            <h1>{result.fight.won ? "Victory" : "Defeat"}</h1>
            <Report fight={result.fight} />
            {result.fight.won ? (
              <>
                <h3>+{result.first ? 100 : 35} party XP per knight</h3>
                <div className="actions">
                  <Currency id={6} n={gains.gold} />
                  <Currency id={7} n={gains.shards} />
                </div>
                <button
                  className="prize"
                  onClick={() => openItem(save.gear[0].id)}
                >
                  <Item g={save.gear[0]} />
                  View in armory
                </button>
              </>
            ) : (
              <p>
                Replay an earlier stage for XP or enhance your gear to get
                stronger.
              </p>
            )}
            <button
              className="primary"
              onClick={() => {
                end(undefined);
                if (result.fight.won && stage < stages.length - 1)
                  select(stage + 1);
              }}
            >
              {result.fight.won && stage < stages.length - 1
                ? "Next stage"
                : "Back to map"}
            </button>
            <button
              className="link"
              onClick={() => {
                end(undefined);
                start(simulate(save, stage));
              }}
            >
              Fight again
            </button>
          </div>
        </div>
      )}
      {settings && (
        <SettingsPanel
          save={save}
          close={() => show(false)}
          restore={(data) => {
            update((s) => Object.assign(s, withReserves(data)));
            choose(data.team[0]);
            go(0);
            select(Math.min(data.cleared, stages.length - 1));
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
