import { SettingsPanel } from "./Settings";
import { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Map, Users, Shield, Sparkles, Settings } from "lucide-react";
import "@fontsource/cinzel/latin-600.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "./style.css";
import { stages, scenery, reward, type Save, bounty } from "./game";
import { loadGame, persist } from "./storage";
import { Currency, Item, type Update } from "./ui";
import { Campaign } from "./Campaign";
import { Armory, Knights, Summon } from "./Collection";
import { simulate } from "./combat";
import { Battle } from "./Battle";

const pages = ["Campaign", "Knights", "Armory", "Summon"];
const icons = [Map, Users, Shield, Sparkles];
function App({ initial }: { initial: Save }) {
  const screen = useRef<HTMLDivElement>(null);
  const [save, set] = useState(initial);
  const [error, warn] = useState("");
  const [page, go] = useState(0);
  const [settings, show] = useState(false);
  const [item, selectItem] = useState("");
  const [stage, select] = useState(
    Math.min(initial.cleared, stages.length - 1),
  );
  const [fight, start] = useState<ReturnType<typeof simulate>>();
  const [result, end] = useState<{ won: boolean; first: boolean }>();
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
    end({ won: fight.won, first: stage === save.cleared });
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
      <div inert={!!(fight || result || settings)}>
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
            edit={() => go(1)}
          />
        ) : page === 1 ? (
          <Knights {...{ save, update }} armory={openItem} />
        ) : page === 2 ? (
          <Armory {...{ save, update }} initial={item} play={() => go(0)} />
        ) : (
          <Summon {...{ save, update }} />
        )}
      </div>
      {fight && <Battle {...{ fight, stage, finish }} />}
      {result && (
        <div className="veil">
          <div className="panel detail result">
            <small>{stages[stage]}</small>
            <h1>{result.won ? "Victory" : "Defeat"}</h1>
            {result.won ? (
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
                if (result.won && stage < stages.length - 1) select(stage + 1);
              }}
            >
              {result.won && stage < stages.length - 1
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
            update((s) => Object.assign(s, data));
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
const root = createRoot(document.getElementById("root")!);
loadGame()
  .then((initial) => root.render(<App initial={initial} />))
  .catch(() =>
    root.render(
      <p>Unable to load your save. Check browser storage and reload.</p>,
    ),
  );
