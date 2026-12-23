import { GarethTrial } from "./kingdom/GarethTrial";
import { RowanTrial } from "./kingdom/RowanTrial";
import { ForgeTrial } from "./ForgeTrial";
import { VaultTrial } from "./VaultTrial";
import { DisplayOptions } from "./DisplayOptions";
import { lazy, Suspense, useState, useEffect, useRef } from "react";
import { VersionNotice } from "./VersionNotice";
import { Kingdoms } from "./kingdom/Kingdoms";
import { Sound } from "./Sound";
import { listen } from "./music";
import {
  ArrowLeft,
  ChevronRight,
  BookOpen,
  Anvil,
  Landmark,
  Images,
  Sparkles,
  Plus,
  Play,
  Castle,
  HardDrive,
} from "lucide-react";
import { Summon } from "./Collection";
import { Gallery } from "./Gallery";
import { App } from "./App";
import {
  fresh,
  type Save,
  stages,
  totalCleared,
  difficulties,
  cleared,
} from "./game";
import { Dispatch } from "./kingdom/CampaignMap";
import { chapters, scenery } from "./game";
import { enter, readKingdoms, library, type Slot } from "./storage";
import { Face } from "./ui";
import "./menu.css";

function Summary({ slot }: { slot: Slot }) {
  const s = slot.data;
  return (
    <span className="saveInfo">
      <small>
        {slot.manual ? "Checkpoint" : "Autosave"}
        {slot.savedAt
          ? " · " +
            new Date(slot.savedAt).toLocaleString(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
            })
          : ""}
      </small>
      <b>{slot.name}</b>
      <span>
        {difficulties[s.difficulty ?? 0]} {cleared(s)}/{stages.length} · Tower{" "}
        {s.towerHard ? "Hard " + (s.hardTower ?? 0) : (s.tower ?? 0)}/100 ·
        Dragon {s.dragonHard ? "Hard " + (s.hardDragon ?? 0) : (s.dragon ?? 0)}
        /15
      </span>
      <span>
        {s.roster.length} knights · {totalCleared(s)} stages cleared
      </span>
    </span>
  );
}
type Library = Awaited<ReturnType<typeof library>>;
const WonderTrial = lazy(() => import("./kingdom/WonderTrial"));
export function Menu({ initial }: { initial: Library }) {
  const [{ saves, current }, setLibrary] = useState(initial);
  const [game, play] = useState<Save>();
  useEffect(listen, []);
  const [kingdoms, rule] = useState<"quick" | "atlas">();
  const [world, setWorld] = useState<import("./kingdom/world").World>();
  useEffect(() => {
    if (kingdoms || game) return;
    let active = true;
    readKingdoms()
      .then((book) => {
        if (active) setWorld(book?.games[book.last ?? 0]);
      })
      .catch(() => {
        if (active)
          warn("Kingdoms save unavailable. Open Kingdoms for details.");
      });
    return () => {
      active = false;
    };
  }, [kingdoms, game]);
  const [wonders, showWonders] = useState(() =>
    ["#wonders", "#memorials", "#repairs"].includes(location.hash),
  );
  const [gareth, showGareth] = useState(() => location.hash === "#gareth");
  const [rowan, showRowan] = useState(() =>
    ["#rowan", "#elara"].includes(location.hash),
  );
  const [practice, trySummons] = useState(false);
  const [forge, tryForge] = useState(() =>
    ["#forge", "#runes"].includes(location.hash),
  );
  const [trial, showTrial] = useState(() =>
    [
      "#ashwing",
      "#skirmish",
      "#ford",
      "#hunts",
      "#siege",
      "#cavalry",
      "#ashes",
    ].includes(location.hash),
  );
  const [gallery, browse] = useState(false);
  const [listing, list] = useState(false);
  const [busy, wait] = useState(false);
  const [error, warn] = useState("");
  async function launch(key?: string) {
    if (busy) return;
    wait(true);
    warn("");
    try {
      play(await enter(key));
      list(false);
    } catch {
      warn("Could not open this campaign. Check browser storage.");
    } finally {
      wait(false);
    }
  }
  async function home() {
    setLibrary(await library());
    play(undefined);
  }
  if (forge)
    return (
      <ForgeTrial
        leave={() => {
          history.replaceState(null, "", location.pathname + location.search);
          tryForge(false);
        }}
      />
    );
  if (wonders)
    return (
      <Suspense fallback={<div className="realmError">Opening Ironhold…</div>}>
        <WonderTrial
          leave={() => {
            if (["#wonders", "#memorials", "#repairs"].includes(location.hash))
              history.replaceState(
                null,
                "",
                location.pathname + location.search,
              );
            showWonders(false);
          }}
        />
      </Suspense>
    );
  if (gareth)
    return (
      <GarethTrial
        leave={() => {
          history.replaceState(null, "", location.pathname + location.search);
          showGareth(false);
        }}
      />
    );
  if (rowan)
    return (
      <RowanTrial
        lantern={location.hash === "#elara"}
        leave={() => {
          history.replaceState(null, "", location.pathname + location.search);
          showRowan(false);
        }}
      />
    );
  if (trial)
    return (
      <VaultTrial
        leave={() => {
          if (
            [
              "#ashwing",
              "#skirmish",
              "#ford",
              "#hunts",
              "#siege",
              "#cavalry",
              "#ashes",
            ].includes(location.hash)
          )
            history.replaceState(null, "", location.pathname + location.search);
          showTrial(false);
        }}
      />
    );
  if (kingdoms)
    return (
      <Kingdoms quick={kingdoms === "quick"} leave={() => rule(undefined)} />
    );
  if (practice) return <PracticeHall leave={() => trySummons(false)} />;
  if (gallery)
    return (
      <div className="titleGallery">
        <Sound compact />
        <button className="link" onClick={() => browse(false)}>
          <ArrowLeft size={17} />
          Main menu
        </button>
        <Gallery save={current?.data} />
        <VersionNotice />
      </div>
    );
  if (game) return <App initial={game} home={home} />;
  return (
    <main
      className="mainMenu newDawn"
      style={{
        backgroundImage:
          "linear-gradient(90deg, #03090ff7 0%, #05101acc 29%, #04121a30 75%),linear-gradient(0deg,#040911a1,transparent 55%),url(/" +
          scenery[world?.chapter ?? 0] +
          ".webp)",
      }}
    >
      {!busy && <VersionNotice />}
      <Sound compact />
      <DisplayOptions compact />
      <section className={listing ? "saveLibrary" : "titleMenu"}>
        <div className="titleCrest">
          <img src="/crest.svg" alt="" />
        </div>
        {listing ? (
          <>
            <h1>Load game</h1>
            <p>
              Loading a checkpoint starts a separate campaign. The checkpoint
              stays here.
            </p>
            <div className="saveList">
              {saves.map((s) => (
                <button
                  key={s.key}
                  disabled={busy}
                  onClick={() => launch(s.key)}
                >
                  <Face id={s.data.team[0]} save={s.data} />
                  <Summary slot={s} />
                  <ChevronRight size={18} />
                </button>
              ))}
            </div>
            <button
              className="secondary"
              disabled={busy}
              onClick={() => list(false)}
            >
              <ArrowLeft size={17} />
              Back
            </button>
          </>
        ) : (
          <>
            <h1>Oathbound</h1>
            <small>Kingdoms of the March</small>
            {world && world.winner === undefined && <Dispatch w={world} />}
            <div className="menuButtons">
              {(!world || world.winner === undefined) && (
                <button
                  className="primary"
                  onClick={() => rule("quick")}
                  disabled={busy}
                >
                  <Play size={16} />{" "}
                  {world
                    ? "Continue · " +
                      chapters[world.chapter] +
                      " · Day " +
                      world.day
                    : "Begin the King’s Road"}
                </button>
              )}
              <button
                className={
                  world?.winner !== undefined ? "primary" : "secondary"
                }
                onClick={() => rule("atlas")}
                disabled={busy}
                aria-label="Kingdoms"
              >
                <Castle size={18} />
                {world ? "Campaigns" : "Choose another realm"}
              </button>
            </div>
            <button
              className="trialBanner"
              onClick={() => showTrial(true)}
              disabled={busy}
            >
              <span>
                Ashwing’s vault<small>Tactical trial</small>
              </span>
              <ChevronRight size={18} />
            </button>
            <div className="titleExtras">
              <button onClick={() => browse(true)}>
                <Images size={15} /> Gallery
              </button>
              <button onClick={() => trySummons(true)} disabled={busy}>
                <Sparkles size={15} /> Try summoning
              </button>
              <button onClick={() => tryForge(true)} disabled={busy}>
                <Anvil size={15} /> Try forging
              </button>
              <button onClick={() => showWonders(true)} disabled={busy}>
                <Landmark size={15} /> Wonders
              </button>
              <span>Adventure</span>
              {current && (
                <button
                  disabled={busy}
                  onClick={() => launch(current.key)}
                  aria-label="Continue"
                  title={current.name}
                >
                  <Play size={14} />
                  Continue · {current.name}
                </button>
              )}
              {!!saves.length && (
                <button onClick={() => list(true)}>
                  <BookOpen size={15} />
                  Load game
                </button>
              )}
              <button onClick={() => launch()} disabled={busy}>
                <Plus size={15} />
                New game
              </button>
            </div>
            <p>
              <HardDrive size={14} />
              Single player · Saved in this browser
            </p>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </section>
    </main>
  );
}

// This component owns the entire practice session. No slot or world is opened.
function PracticeHall({ leave }: { leave: () => void }) {
  const [save, setSave] = useState<Save>(() => ({
    ...fresh(),
    kingdom: true,
    roster: [0, 1, 2, 3],
  }));
  const gallery = useRef<HTMLDialogElement>(null);
  const [selected, select] = useState<number>();
  return (
    <div className="practiceHall">
      <div className="practiceNav">
        <button className="link" onClick={leave}>
          <ArrowLeft size={17} /> Main menu
        </button>
        <Sound compact />
      </div>
      <Summon
        practice
        save={save}
        update={(change) => {
          const draft = structuredClone(save);
          change(draft);
          draft.shards = save.shards;
          setSave(draft);
        }}
        inspect={(id) => {
          select(id);
          gallery.current?.showModal();
        }}
      />
      <dialog
        className="practiceBook"
        aria-label="Practice gallery"
        ref={gallery}
        onClose={() => select(undefined)}
      >
        <div className="titleGallery">
          <button className="link" onClick={() => gallery.current?.close()}>
            <ArrowLeft size={17} /> Back to summoning
          </button>
          {selected !== undefined && (
            <Gallery save={save} initialKnight={selected} />
          )}
        </div>
      </dialog>
      <VersionNotice />
    </div>
  );
}
