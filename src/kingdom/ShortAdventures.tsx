import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Crown,
  Flame,
  Shield,
  Star,
  Swords,
  Tent,
  X,
} from "lucide-react";
import { chapters, names, numerals, roles, scenery } from "../game";
import { illustration } from "../art";
import { Face } from "../ui";
import { Battle } from "../Battle";
import { useAutoBattle } from "../AutoBattle";
import { Report } from "../Report";
import { VersionNotice } from "../VersionNotice";
import type { LiveBattle } from "../combat";
import { effects } from "../status";
import type { Chronicle } from "./world";
import { deploy, layouts } from "./tactics";
import { hexName } from "../vault";
import { BattlePlan } from "../WarTable";
import { adventures, type Tale } from "./adventures";
import {
  borrowedLevel,
  canRest,
  challenge,
  embark,
  enemyLevel,
  gifts,
  makeCamp,
  options,
  previewSortie,
  seals,
  settleSortie,
  sortieBattle,
  stageOf,
  storeSortie,
  taleOf,
  type Formation,
  type Path,
  type Sortie,
  type TaleRecord,
} from "./sorties";
import "./adventures.css";

function landscape(t: Tale) {
  return "url(/" + scenery[t.chapter] + ".webp)";
}
function Stars({ count }: { count: number }) {
  return (
    <span className="taleStars" role="img" aria-label={count + " of 3 seals"}>
      {[1, 2, 3].map((i) => (
        <Star key={i} size={16} fill={count >= i ? "currentColor" : "none"} />
      ))}
    </span>
  );
}
function Captain({ id }: { id: number }) {
  return (
    <>
      <Face id={id} />
      <span>
        {names[id]}
        <em>{roles[id]}</em>
      </span>
    </>
  );
}
function BookPage({
  tale: t,
  record,
  enter,
}: {
  tale: Tale;
  record?: TaleRecord;
  enter: (run: Sortie) => void;
}) {
  const active = record && !record.run.result ? record.run : undefined;
  const [replace, restart] = useState(false);
  const [id, pick] = useState(active?.captain ?? t.captains[0]);
  const [iron, harden] = useState(active?.iron ?? false);
  const resume = active && !replace;
  const [ending, read] = useState<Path>();
  return (
    <section className="talePage" style={{ backgroundImage: landscape(t) }}>
      <div className="taleHero" key={id} style={illustration(id, true)} />
      <div className="taleText">
        <small>
          {numerals[t.chapter]} · {chapters[t.chapter]}
        </small>
        <h1>{t.title}</h1>
        <p>{ending === undefined ? t.hook : t.endings[ending]}</p>
        <div className="taleLine">
          {resume ? "Your captain" : "Choose a captain"}
        </div>
        <div className="taleChoices">
          {resume ? (
            <span className="taleCaptain">
              <Captain id={active.captain} />
            </span>
          ) : (
            t.captains.map((c) => (
              <button key={c} aria-pressed={id === c} onClick={() => pick(c)}>
                <Captain id={c} />
              </button>
            ))
          )}
        </div>
        <div className="taleLine">Borrowed company · Lv {borrowedLevel}</div>
        <div className="taleParty">
          {t.companions.map((c) => (
            <span key={c}>
              <Captain id={c} />
            </span>
          ))}
        </div>
        {resume ? (
          <p className="taleHint">
            {active.iron ? "Iron oath" : "Standard"} ·{" "}
            {active.pending !== undefined
              ? "Battle underway"
              : active.rested
                ? "Camp used"
                : "Ready to ride"}{" "}
            · {active.route.length} of 3 won
          </p>
        ) : (
          <button
            className="ironOath"
            aria-pressed={iron}
            onClick={() => harden(!iron)}
          >
            <Flame size={22} />
            <span>
              Iron oath <b>{iron ? "On" : "Off"}</b>
              <em>Stronger enemies · No camp</em>
            </span>
          </button>
        )}
        {replace && (
          <p role="alert">Starting again replaces your unfinished ride here.</p>
        )}
        <div className="taleActions">
          <button
            className="primary"
            onClick={() => enter(resume ? active : embark(t, id, iron))}
          >
            {resume
              ? "Continue · Battle " + (stageOf(active) + 1)
              : replace
                ? "Replace and ride"
                : "Ride out"}
            <ArrowRight size={17} />
          </button>
          {active && (
            <button
              className="link"
              onClick={() => {
                restart(!replace);
                pick(active.captain);
                harden(active.iron);
              }}
            >
              {replace ? "Cancel" : "Start over"}
            </button>
          )}
        </div>
        <em>
          {record?.victories
            ? record.victories +
              (record.victories === 1 ? " win · " : " wins · ") +
              record.endings.length +
              "/2 endings" +
              (record.iron ? " · Iron oath won" : "")
            : "Three battles · Two endings · Separate save"}
        </em>
        {!!record?.endings.length && (
          <div className="taleReads">
            <em>Reread</em>
            {record.endings.map((b) => (
              <button
                key={b}
                aria-pressed={ending === b}
                onClick={() => read(ending === b ? undefined : b)}
              >
                {t.roads[1][b].name}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function ShortAdventures({
  book,
  store,
  back,
}: {
  book: Chronicle;
  store: (book: Chronicle) => void;
  back: () => void;
}) {
  const [t, select] = useState(
    () =>
      adventures.find((x) => {
        const r = book.adventures?.[x.key];
        return r && !r.run.result;
      }) ?? adventures[0],
  );
  const [playing, play] = useState(false);
  const [report, show] = useState<LiveBattle>();
  const record = book.adventures?.[t.key],
    run = playing ? record?.run : undefined;
  const save = (next: Sortie) => store(storeSortie(book, next));
  const leave = () => {
    show(undefined);
    play(false);
  };
  if (run?.pending !== undefined)
    return (
      <TaleBattle
        run={run}
        finish={(f) => {
          save(settleSortie(run, f));
          show(f);
        }}
      />
    );
  return (
    <main className="shortTales">
      <div className="taleShell" inert={!!report}>
        <div className="taleNav">
          <button onClick={run ? leave : back}>
            <ArrowLeft size={17} />
            {run ? "Short adventures" : "Kingdoms"}
          </button>
          <strong>
            <Compass size={21} />
            {run ? t.title : "Short adventures"}
          </strong>
          <span>
            {run ? (
              run.iron ? (
                "Iron oath"
              ) : (
                "Standard"
              )
            ) : (
              <>
                <Star size={16} fill="currentColor" aria-label="Seals" />{" "}
                {adventures.reduce(
                  (s, a) => s + (book.adventures?.[a.key]?.seals ?? 0),
                  0,
                )}{" "}
                / 18
              </>
            )}
          </span>
        </div>
        {!run ? (
          <div className="taleShelf">
            <div className="taleList" aria-label="Choose an adventure">
              {adventures.map((a) => {
                const r = book.adventures?.[a.key];
                return (
                  <button
                    key={a.key}
                    style={{ backgroundImage: landscape(a) }}
                    aria-pressed={t === a}
                    onClick={() => select(a)}
                  >
                    <span>
                      <small>
                        {numerals[a.chapter]} · {chapters[a.chapter]}
                      </small>
                      {a.title}
                    </span>
                    {r && !r.run.result ? (
                      <em>Resume</em>
                    ) : (
                      <Stars count={r?.seals ?? 0} />
                    )}
                  </button>
                );
              })}
            </div>
            <BookPage
              key={t.key}
              tale={t}
              record={record}
              enter={(r) => {
                save(r);
                play(true);
              }}
            />
          </div>
        ) : run.result ? (
          <Ending run={run} leave={leave} />
        ) : (
          <Journey key={stageOf(run)} run={run} save={save} />
        )}
      </div>
      {report && run && (
        <div className="veil">
          <div
            className="panel detail result"
            role="dialog"
            aria-label="Battle results"
          >
            <button
              autoFocus
              className="taleDismiss"
              onClick={() => show(undefined)}
              aria-label="Close results"
            >
              <X />
            </button>
            <small>
              {t.title} · Battle {stageOf(run)}
            </small>
            <h1>{report.won ? "Victory" : "Defeat"}</h1>
            <Report fight={report} />
            {!run.result && (
              <p>
                <strong>{gifts(run).at(-1)?.gift} secured</strong> · Each ally
                recovers 25% of max HP.
              </p>
            )}
            <button className="primary" onClick={() => show(undefined)}>
              {run.result ? "Read the ending" : "Continue journey"}
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}
      <VersionNotice />
    </main>
  );
}
function TaleBattle({
  run,
  finish,
}: {
  run: Sortie;
  finish: (fight: LiveBattle) => void;
}) {
  const [fight] = useState(() => sortieBattle(run));
  const control = useAutoBattle();
  return (
    <div className="game">
      <Battle
        fight={fight}
        chapter={taleOf(run).chapter}
        control={control}
        mode="Kingdoms"
        title={options(run)[run.pending!].name}
        stage={stageOf(run)}
        finish={() => finish(fight)}
      />
    </div>
  );
}

// Each realm has a nine-tile sheet painted for its campaign map.
const landmarks = [
  ["ironhold", 8, 6, 5, 0, 3],
  ["blackwood", 1, 0, 4, 2, 3],
  ["winter", 1, 6, 7, 8, 3],
  ["emerald", 7, 8, 5, 6, 4],
  ["karth", 6, 5, 7, 1, 2],
  ["cinder", 4, 5, 3, 7, 6],
] as const;
function RoadMap({
  run,
  branch,
  choose,
}: {
  run: Sortie;
  branch: Path;
  choose: (path: Path) => void;
}) {
  const tale = taleOf(run),
    stage = stageOf(run);
  const [sheet, ...tiles] = landmarks[tale.chapter];
  const stops = [...tale.roads.flat(), tale.last];
  const point = (i: number) => [
    17 + Math.floor(i / 2) * 33,
    i === 4 ? 50 : i % 2 === 0 ? 25 : 73,
  ];
  const visited = (i: number) => run.route[Math.floor(i / 2)] === i % 2;
  return (
    <div className="taleMap" style={{ backgroundImage: landscape(tale) }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {[
          [0, 2],
          [0, 3],
          [1, 2],
          [1, 3],
          [2, 4],
          [3, 4],
        ].map(([from, to]) => {
          const [x, y] = point(from),
            [u, v] = point(to);
          const reached =
            visited(from) && (visited(to) || stage * 2 + branch === to);
          return (
            <path
              key={from + "-" + to}
              d={`M${x},${y} C${x + 16},${y} ${u - 16},${v} ${u},${v}`}
              className={reached ? "travelled" : ""}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
      </svg>
      {stops.map((stop, i) => {
        const [x, y] = point(i),
          tile = tiles[i],
          act = Math.floor(i / 2),
          current = stage === act;
        return (
          <button
            key={stop.name}
            className={
              "taleNode " +
              (visited(i) ? "visited" : act < stage ? "missed" : "")
            }
            style={{ left: x + "%", top: y + "%" }}
            disabled={!current}
            aria-pressed={current && branch === i % 2}
            onClick={() => choose((i % 2) as Path)}
          >
            <i
              style={{
                backgroundImage: "url(/atlas/" + sheet + "-landmarks.webp)",
                backgroundPosition:
                  (tile % 3) * 50 + "% " + Math.floor(tile / 3) * 50 + "%",
              }}
            />
            <span>
              {visited(i) ? (
                <Check size={14} />
              ) : i === 4 ? (
                <Crown size={15} />
              ) : null}
              {stop.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
function Journey({ run, save }: { run: Sortie; save: (next: Sortie) => void }) {
  const [branch, choose] = useState<Path>(0);
  const t = taleOf(run),
    stage = stageOf(run),
    stop = options(run)[branch],
    road = t.roads[stage]?.[branch];
  const plan = previewSortie(run, branch);
  const { team, formation, board, goal } = plan;
  const objective = !board.line
    ? "Evade Ashwing’s breath"
    : goal.type === "Break"
      ? "Defeat " + names[plan.ids[goal.target]] + " by round 2"
      : "Hold " + hexName(board.line.objective!) + " at end of round 2";
  return (
    <div className="taleJourney">
      <section className="taleBoard">
        <RoadMap run={run} branch={branch} choose={choose} />
        <div className="taleRanks">
          {board.line && (
            <div className="taleRow">
              <small>Formation</small>
              <div>
                {(Object.keys(layouts) as Formation[]).map((f) => (
                  <button
                    key={f}
                    onClick={() =>
                      save({ ...run, formation: f, slots: undefined })
                    }
                    aria-pressed={deploy(team, layouts[f]).every(
                      (cell, i) => cell === formation[i],
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="taleUnits">
            {team.map((id, i) => (
              <div key={id}>
                <Face id={id} />
                <div>
                  <b>{names[id]}</b>
                  <meter
                    min={0}
                    max={1}
                    value={run.hp[i]}
                    aria-label={names[id] + " health"}
                  />
                  <em>
                    {hexName(board.positions[i])} ·{" "}
                    {Math.round(run.hp[i] * 100)}% HP
                  </em>
                </div>
              </div>
            ))}
          </div>
          <div className="taleRow">
            <em>{objective}</em>
            <button
              className="link"
              disabled={!canRest(run)}
              onClick={() => save(makeCamp(run))}
            >
              <Tent size={16} />
              {run.iron
                ? "No camp"
                : run.rested
                  ? "Camp used"
                  : "Camp · Full heal"}
            </button>
          </div>
        </div>
      </section>
      <section className="taleOrders">
        <small>
          Battle {stage + 1} of 3 · {road ? "Choose a road" : "Final stand"}
        </small>
        <h2>{stop.name}</h2>
        <p>{stop.story}</p>
        <div className="taleLine">
          Opposition · Lv {enemyLevel(run, stop)}
          {!road && run.iron && t.ironPower
            ? " · +" + Math.round(100 * (t.ironPower - 1)) + "% HP & ATK"
            : ""}
        </div>
        <div className="taleEnemies">
          {stop.foes.map((id, i) => (
            <span key={i}>
              <Face id={id} />
              {names[id]}
            </span>
          ))}
        </div>
        {road && (
          <div className="taleBoon">
            <strong>
              <Shield size={16} />
              {road.gift} · Victory boon
            </strong>
            <p>
              {effects[road.boon][0]} · {effects[road.boon][1]} for the first
              two turns of each later fight.
            </p>
          </div>
        )}
        {stage > 0 && (
          <div className="taleGifts">
            <small>Opening blessings · 2 turns</small>
            {gifts(run).map((r) => (
              <p key={r.gift}>
                <strong>{r.gift}</strong> · {effects[r.boon][1]}
              </p>
            ))}
          </div>
        )}
        <div className="taleFoot">
          <p>
            Extra seals ·{" "}
            {run.protected
              ? "Keep " + names[t.ward] + " standing"
              : "Escort fallen"}{" "}
            · {run.rested ? "Camp used" : "Win without camping"}
          </p>
          <BattlePlan
            plan={plan}
            mode="Campaign"
            stage={stage}
            heading={t.title}
            escort={run.protected ? t.ward : undefined}
            preview={(slots, engine) =>
              previewSortie(run, branch, slots, engine)
            }
            apply={(slots, engine) =>
              save({ ...run, slots: [...slots], engine })
            }
          />
          <button
            className="primary"
            onClick={() => save(challenge(run, branch))}
          >
            <Swords size={19} /> Begin battle
          </button>
        </div>
      </section>
    </div>
  );
}
function Ending({ run, leave }: { run: Sortie; leave: () => void }) {
  const t = taleOf(run),
    won = run.result === "won";
  const road =
    stageOf(run) === 3 ? t.last : t.roads[stageOf(run) - 1][run.route.at(-1)!];
  return (
    <section
      className="talePage"
      style={{ backgroundImage: landscape(t) }}
      data-ending
    >
      <div
        className="taleHero"
        style={illustration(won ? t.ward : run.captain, true)}
      />
      <div className="taleText">
        <small>
          {won
            ? "Epilogue · " + t.roads[1][run.route[1]].name
            : "Defeated at " + road.name}
        </small>
        <h1>
          {won
            ? run.protected
              ? t.honour
              : "Journey complete"
            : "The road ends"}
        </h1>
        <p>
          {won
            ? t.endings[run.route[1]]
            : "Your company could not break through. Choose another captain, change your formation or take a different road."}
        </p>
        <div className="taleLine">Seals earned</div>
        <Stars count={seals(run)} />
        <p>
          {won ? "Victory" : "No victory"} ·{" "}
          {run.protected ? names[t.ward] + " survived" : "Escort fallen"} ·{" "}
          {run.rested ? "Camp used" : "No camp"}
        </p>
        <button className="primary" onClick={leave}>
          Return to adventures
        </button>
      </div>
    </section>
  );
}
