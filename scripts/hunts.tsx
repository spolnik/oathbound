// A disposable practice party. Never import or write the saved game.
import { createRoot } from "react-dom/client";
import { useState } from "react";
import "@fontsource/cinzel/latin-600.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "../src/adventure.css";
import "../src/style.css";
import "../src/progression.css";
import { Battle } from "../src/Battle";
import { Party } from "../src/Party";
import { Report } from "../src/Report";
import { Dungeons } from "../src/Dungeons";
import { Campaign } from "../src/Campaign";
import { createBattle, type LiveBattle } from "../src/combat";
import {
  fresh,
  makeGear,
  makeTreasure,
  maxLevel,
  xpAtLevel,
  scenery,
  type Save,
} from "../src/game";
import { chooseTrial, encounter, type Dungeon } from "../src/modes";
import { randomFor } from "../src/kingdom/land";

function practice(full: boolean) {
  const s = fresh();
  s.depths = [10, 10, 10];
  s.dragon = 15;
  s.hardDragon = 15;
  s.xp.fill(xpAtLevel(s, maxLevel));
  for (const owner of s.roster) {
    for (const slot of [0, 2, 3, 5, 1, 4].slice(0, full ? 6 : 4)) {
      const main = [2, 0, 1, 1, 2, 3][slot];
      s.gear.push({
        ...makeGear(slot, [2, 2, 1, 1, 3, 3][slot], 5, 2),
        main,
        owner,
        plus: full ? 12 : 8,
        subs: [
          [6, 5],
          [7, 5],
        ],
      });
    }
    const key = (
      [
        "coalheart",
        "thornwake",
        "sunderspark",
        "vesper",
        "thornwake",
        "rimewall",
      ] as const
    )[owner];
    s.gear.push({ ...makeTreasure(key, 4, randomFor(177 + owner)), owner });
  }
  return s;
}
function Trials() {
  const [full, setFull] = useState(true),
    [save, setSave] = useState(() => practice(true));
  const [mode, change] = useState<Dungeon | "Dragon">("Forge"),
    [stage, select] = useState(9);
  const [fight, start] = useState<LiveBattle>(),
    [result, report] = useState<LiveBattle>();
  const [slot, edit] = useState<number>(),
    [auto, toggle] = useState(true);
  const control = { auto, toggleAuto: () => toggle(!auto) };
  const { chapter, title } = encounter(save, mode, stage);
  const update = (apply: (s: Save) => void) => {
    const copy = structuredClone(save);
    apply(copy);
    setSave(copy);
  };
  const battle = () => start(createBattle(save, stage, randomFor(1447), mode));
  const finish = () => {
    report(fight);
    start(undefined);
  };
  const travel = { save, stage, select, battle, edit, control };
  return (
    <div
      className={"game " + (fight ? "dim" : "")}
      style={{
        background: "center / cover url(/" + scenery[chapter] + ".webp)",
      }}
    >
      {fight ? (
        <Battle {...{ fight, stage, mode, chapter, title, finish, control }} />
      ) : (
        <>
          <div className="trialHeader">
            <small>Practice · No rewards or saves</small>
            <label>
              Armor per knight
              <select
                value={full ? "full" : "partial"}
                onChange={() => {
                  setFull(!full);
                  setSave({
                    ...practice(!full),
                    team: save.team,
                    dragonHard: save.dragonHard,
                  });
                }}
              >
                <option value="partial">Four pieces +8</option>
                <option value="full">Six pieces +12</option>
              </select>
            </label>
          </div>
          {mode === "Dragon" ? (
            <Campaign
              {...travel}
              mode={mode}
              difficulty={(i) =>
                update((s) => chooseTrial(s, "Dragon", i === 1))
              }
              backToDungeons={() => {
                change("Forge");
                select(9);
              }}
            />
          ) : (
            <Dungeons {...travel} update={update} mode={mode} change={change} />
          )}
          {slot !== undefined && (
            <Party
              save={save}
              initial={slot}
              close={() => edit(undefined)}
              apply={(team) => {
                update((s) => (s.team = team));
                edit(undefined);
              }}
            />
          )}
          {result && (
            <div className="veil">
              <div className="panel detail result">
                <small>{title} · Practice</small>
                <h2>{result.won ? "Victory" : "Defeat"}</h2>
                <Report fight={result} />
                <button className="primary" onClick={() => report(undefined)}>
                  Back to trials
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<Trials />);
